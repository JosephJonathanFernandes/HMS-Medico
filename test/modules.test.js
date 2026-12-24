import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';

import Appointment from '../src/modules/appointments/models/Appointment.js';
import Invoice from '../src/modules/billing/models/Invoice.js';
import Doctor from '../src/modules/doctors/models/Doctor.js';
import MedicalRecord from '../src/modules/emr/models/MedicalRecord.js';
import LabOrder from '../src/modules/lab/models/LabOrder.js';
import Notification from '../src/modules/notifications/models/Notification.js';
import Patient from '../src/modules/patients/models/Patient.js';
import { addStockSchema } from '../src/modules/pharmacy/validators/pharmacyValidator.js';
import { verifyToken } from '../src/common/index.js';
import validate from '../src/common/middleware/validate.js';
import { slotKeys, isOverlapping, hasValidRange } from '../src/modules/appointments/utils/slotUtils.js';
import migrateAppointments from '../src/modules/appointments/utils/backfillSlotKeys.js';
import { bookAppointment } from '../src/modules/appointments/controllers/appointmentController.js';
import { createInvoice, recordPayment } from '../src/modules/billing/controllers/billingController.js';
import { getDoctors } from '../src/modules/doctors/controllers/doctorController.js';
import { addPrescription } from '../src/modules/emr/controllers/emrController.js';
import { enterResult } from '../src/modules/lab/controllers/labController.js';
import { getNotifications } from '../src/modules/notifications/controllers/notificationController.js';
import { getPatients } from '../src/modules/patients/controllers/patientController.js';

// Run a controller without a database: resolve with the JSON body on success,
// or with the error passed to next().
const callController = (handler, req = {}) =>
  new Promise((resolve) => {
    const res = {
      status() {
        return this;
      },
      json: (value) => resolve({ ok: true, value }),
    };
    handler(req, res, (error) => resolve({ ok: false, error }));
  });

test('patient list paginates by limit and searches case-insensitively', async () => {
  const find = Patient.find;
  const countDocuments = Patient.countDocuments;
  try {
    let query;
    let skip;
    Patient.find = (value) => {
      query = value;
      return {
        sort: () => ({
          skip: (value) => {
            skip = value;
            return { limit: async () => [] };
          },
        }),
      };
    };
    Patient.countDocuments = async () => 0;

    const result = await callController(getPatients, {
      query: { page: '2', limit: '10', search: 'ali' },
    });

    assert.equal(result.ok, true);
    assert.equal(skip, 10);
    assert.equal(query.$or[0].firstName.$options, 'i');
  } finally {
    Patient.find = find;
    Patient.countDocuments = countDocuments;
  }
});

test('doctor list filters department on the department field', async () => {
  const find = Doctor.find;
  const countDocuments = Doctor.countDocuments;
  try {
    let query;
    Doctor.find = (value) => {
      query = value;
      return { sort: () => ({ skip: () => ({ limit: async () => [] }) }) };
    };
    Doctor.countDocuments = async () => 0;

    const result = await callController(getDoctors, {
      query: { department: 'Cardiology' },
    });

    assert.equal(result.ok, true);
    assert.equal(query.department, 'Cardiology');
    assert.equal(query.specialization, undefined);
  } finally {
    Doctor.find = find;
    Doctor.countDocuments = countDocuments;
  }
});

test('appointment slots allow back-to-back visits but reject overlaps', async () => {
  const find = Appointment.find;
  const create = Appointment.create;
  const findOne = Doctor.findOne;
  try {
    Doctor.findOne = () => ({
      select: async () => ({
        availability: [
          { day: 'tuesday', startTime: '10:00', endTime: '12:00', isAvailable: true },
        ],
      }),
    });
    Appointment.find = async () => [
      { startTime: '10:00', endTime: '10:30' },
    ];
    let created;
    Appointment.create = async (doc) => {
      created = doc;
      return doc;
    };
    const base = { patientId: 'p1', doctorId: 'd1', date: '2026-12-22' };

    let result = await callController(bookAppointment, {
      user: { id: 'u1' },
      body: { ...base, startTime: '10:30', endTime: '11:00' },
    });
    assert.equal(result.ok, true);
    assert.ok(created);

    created = undefined;
    result = await callController(bookAppointment, {
      user: { id: 'u1' },
      body: { ...base, startTime: '10:15', endTime: '10:45' },
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.statusCode, 409);
    assert.equal(created, undefined);

    result = await callController(bookAppointment, {
      user: { id: 'u1' },
      body: { ...base, startTime: '11:00', endTime: '10:00' },
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.statusCode, 400);

    result = await callController(bookAppointment, {
      user: { id: 'u1' },
      body: { ...base, startTime: '09:00', endTime: '09:30' },
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.statusCode, 409);
  } finally {
    Appointment.find = find;
    Appointment.create = create;
    Doctor.findOne = findOne;
  }
});

test('adding a prescription appends instead of replacing', async () => {
  const findById = MedicalRecord.findById;
  try {
    const record = {
      prescriptions: [{ medicine: 'Existing' }],
      save: async () => {},
    };
    MedicalRecord.findById = async () => record;

    const result = await callController(addPrescription, {
      params: { id: 'r1' },
      body: { medicine: 'New' },
    });

    assert.equal(result.ok, true);
    assert.deepEqual(
      record.prescriptions.map((item) => item.medicine),
      ['Existing', 'New'],
    );
  } finally {
    MedicalRecord.findById = findById;
  }
});

test('entering a lab result completes the order', async () => {
  const findById = LabOrder.findById;
  try {
    const order = { status: 'sample_collected', save: async () => {} };
    LabOrder.findById = async () => order;

    const result = await callController(enterResult, {
      params: { id: 'o1' },
      body: { result: 'Normal' },
    });

    assert.equal(result.ok, true);
    assert.equal(order.status, 'completed');
    assert.equal(order.result, 'Normal');
  } finally {
    LabOrder.findById = findById;
  }
});

test('invoice line amounts include quantity and totals cannot go negative', async () => {
  const create = Invoice.create;
  try {
    let doc;
    Invoice.create = async (value) => {
      doc = value;
      return value;
    };

    let result = await callController(createInvoice, {
      user: { id: 'u1' },
      body: {
        patientId: 'p1',
        items: [{ description: 'Consultation', unitPrice: 100, quantity: 3 }],
        tax: 10,
        discount: 5,
      },
    });
    assert.equal(result.ok, true);
    assert.equal(doc.items[0].amount, 300);
    assert.equal(doc.subtotal, 300);
    assert.equal(doc.totalAmount, 305);

    doc = undefined;
    result = await callController(createInvoice, {
      user: { id: 'u1' },
      body: {
        patientId: 'p1',
        items: [{ description: 'Consultation', unitPrice: 100 }],
        discount: 500,
      },
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.statusCode, 400);
    assert.equal(doc, undefined);
  } finally {
    Invoice.create = create;
  }
});

test('patient notification lists include the linked patient id', async () => {
  const find = Notification.find;
  const countDocuments = Notification.countDocuments;
  try {
    let query;
    Notification.find = (value) => {
      query = value;
      return { sort: () => ({ skip: () => ({ limit: async () => [] }) }) };
    };
    Notification.countDocuments = async () => 0;

    const result = await callController(getNotifications, {
      user: { id: 'u1', role: 'patient' },
      patientScope: 'patient-1',
      query: {},
    });

    assert.equal(result.ok, true);
    assert.deepEqual(query.$or, [
      { recipientId: 'u1' },
      { recipientId: 'patient-1' },
    ]);
  } finally {
    Notification.find = find;
    Notification.countDocuments = countDocuments;
  }
});

test('overlapping bookings share a deterministic slot key', () => {
  const doctor = '5eed02000000000000000001';
  const first = slotKeys(doctor, '2026-12-22T00:00:00.000Z', '10:00', '10:30');
  const overlapping = slotKeys(doctor, '2026-12-22T00:00:00.000Z', '10:15', '10:45');
  const backToBack = slotKeys(doctor, '2026-12-22T00:00:00.000Z', '10:30', '11:00');

  assert.deepEqual(first, [`2026-12-22|${doctor}|10:00`]);
  assert.ok(first.some((key) => overlapping.includes(key)));
  assert.equal(first.some((key) => backToBack.includes(key)), false);
  assert.equal(isOverlapping('10:00', '10:30', '10:30', '11:00'), false);
  assert.equal(hasValidRange('11:00', '10:00'), false);
});

test('legacy appointment migration backfills slot keys', async () => {
  const rows = [
    {
      doctorId: 'd1',
      date: new Date('2026-12-22T00:00:00.000Z'),
      startTime: '10:00',
      endTime: '10:30',
      slotKeys: undefined,
      save: async () => {},
    },
    {
      doctorId: 'd1',
      date: new Date('2026-12-22T00:00:00.000Z'),
      startTime: '10:00',
      endTime: '10:30',
      slotKeys: ['2026-12-22|d1|10:00'],
      save: async () => {},
    },
  ];
  let cursorIndex = 0;
  const Stub = {
    find: () => ({
      cursor: () => ({
        [Symbol.asyncIterator]: async function* () {
          while (cursorIndex < rows.length) yield rows[cursorIndex++];
        },
      }),
    }),
  };

  const updated = await migrateAppointments(Stub);
  assert.equal(updated, 1);
  assert.deepEqual(rows[0].slotKeys, ['2026-12-22|d1|10:00']);
});

test('refresh tokens cannot be used as access tokens', () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'modules-test-secret';
  try {
    const refresh = jwt.sign({ id: 'u1', type: 'refresh' }, process.env.JWT_SECRET);
    let error;
    verifyToken({ headers: { authorization: `Bearer ${refresh}` } }, {}, (value) => {
      error = value;
    });
    assert.equal(error.statusCode, 401);

    const access = jwt.sign(
      { id: 'u1', role: 'admin', type: 'access' },
      process.env.JWT_SECRET
    );
    let passed = false;
    verifyToken({ headers: { authorization: `Bearer ${access}` } }, {}, () => {
      passed = true;
    });
    assert.equal(passed, true);
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});

test('a concurrent invoice payment is rejected instead of overpaid', async () => {
  const findById = Invoice.findById;
  try {
    const invoice = {
      status: 'unpaid',
      balance: 100,
      amountPaid: 0,
      payments: [],
      save: async () => {
        const error = new Error('stale document');
        error.name = 'VersionError';
        throw error;
      },
    };
    Invoice.findById = async () => invoice;

    const result = await callController(recordPayment, {
      params: { id: 'i1' },
      body: { amount: 50, method: 'cash' },
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.statusCode, 409);
  } finally {
    Invoice.findById = findById;
  }
});

test('validation middleware stores Joi-converted values', () => {
  const req = { body: { quantity: '5' } };
  let error;
  validate(addStockSchema)(req, {}, (value) => {
    error = value;
  });

  assert.equal(error, undefined);
  assert.equal(req.body.quantity, 5);

  const invalid = { body: { quantity: 'many' } };
  validate(addStockSchema)(invalid, {}, (value) => {
    error = value;
  });
  assert.equal(error.statusCode, 400);
});
