import AuditLog from '../models/AuditLog.js';
import Appointment from '../../appointments/models/Appointment.js';
import Invoice from '../../billing/models/Invoice.js';
import Doctor from '../../doctors/models/Doctor.js';
import MedicalRecord from '../../emr/models/MedicalRecord.js';
import LabOrder from '../../lab/models/LabOrder.js';
import LabTest from '../../lab/models/LabTest.js';
import Notification from '../../notifications/models/Notification.js';
import Patient from '../../patients/models/Patient.js';
import Dispense from '../../pharmacy/models/Dispense.js';
import Drug from '../../pharmacy/models/Drug.js';
import {
  asyncHandler,
  escapeRegex,
  pagination
} from '../../../common/index.js';

// Cross-module read-only rollup for the administration dashboard.
export const getAnalytics = asyncHandler(async (req, res) => {
  const [
    patients,
    staff,
    appointments,
    records,
    labOrders,
    labTests,
    drugs,
    dispenses,
    notifications,
    invoices,
    invoiceTotals,
    appointmentStatus,
    lowStock
  ] = await Promise.all([
    Patient.countDocuments({ isActive: true }),
    Doctor.countDocuments({ isActive: true }),
    Appointment.countDocuments(),
    MedicalRecord.countDocuments(),
    LabOrder.countDocuments(),
    LabTest.countDocuments({ isActive: true }),
    Drug.countDocuments({ isActive: true }),
    Dispense.countDocuments(),
    Notification.countDocuments(),
    Invoice.countDocuments(),
    Invoice.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: null,
          billed: { $sum: '$totalAmount' },
          paid: { $sum: '$amountPaid' },
          balance: { $sum: '$balance' }
        }
      }
    ]),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Drug.countDocuments({
      isActive: true,
      $expr: { $lt: ['$stock', '$reorderLevel'] }
    })
  ]);

  const money = invoiceTotals[0] || { billed: 0, paid: 0, balance: 0 };

  res.json({
    status: 'success',
    data: {
      counts: {
        patients,
        staff,
        appointments,
        records,
        labOrders,
        labTests,
        drugs,
        dispenses,
        notifications,
        invoices,
        lowStock
      },
      revenue: {
        billed: money.billed,
        paid: money.paid,
        balance: money.balance
      },
      appointmentsByStatus: Object.fromEntries(
        appointmentStatus.map((row) => [row._id, row.count])
      ),
      generatedAt: new Date().toISOString()
    }
  });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const query = {};

  if (req.query.actorId) query.actorId = req.query.actorId;
  if (req.query.method) query.method = String(req.query.method).toUpperCase();
  if (req.query.path) {
    query.path = { $regex: escapeRegex(req.query.path), $options: 'i' };
  }

  const logs = await AuditLog.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await AuditLog.countDocuments(query);

  res.json({
    status: 'success',
    results: logs.length,
    total,
    page,
    data: { logs }
  });
});
