import Patient from '../models/Patient.js';
import { asyncHandler, AppError, escapeRegex, pagination } from '../../../common/index.js';

// create a new patient
export const createPatient = asyncHandler(async (req, res, next) => {
  const patient = await Patient.create(req.body);
  res.status(201).json({
    status: 'success',
    message: 'Patient created',
    data: { patient }
  });
});

// get all patients (with optional search + pagination)
export const getPatients = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const { page, limit, skip } = pagination(req.query);

  const query = { isActive: true };
  if (req.patientScope) query._id = req.patientScope;

  // search by name, email or phone
  if (search) {
    const term = escapeRegex(search);
    query.$or = [
      { firstName: { $regex: term, $options: 'i' } },
      { lastName: { $regex: term, $options: 'i' } },
      { email: { $regex: term, $options: 'i' } },
      { phone: { $regex: term, $options: 'i' } }
    ];
  }

  const patients = await Patient.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Patient.countDocuments(query);

  res.json({
    status: 'success',
    results: patients.length,
    total,
    page,
    data: { patients }
  });
});

// get single patient by id
export const getPatient = asyncHandler(async (req, res, next) => {
  if (req.patientScope && req.params.id !== req.patientScope) {
    return next(new AppError('Patient not found', 404));
  }

  const patient = await Patient.findOne({ _id: req.params.id, isActive: true });
  if (!patient) return next(new AppError('Patient not found', 404));

  res.json({ status: 'success', data: { patient } });
});

// update patient
export const updatePatient = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!patient) return next(new AppError('Patient not found', 404));

  res.json({
    status: 'success',
    message: 'Patient updated',
    data: { patient }
  });
});

// soft delete patient (just mark inactive)
export const deletePatient = asyncHandler(async (req, res, next) => {
  const patient = await Patient.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!patient) return next(new AppError('Patient not found', 404));

  res.json({ status: 'success', message: 'Patient deleted' });
});
