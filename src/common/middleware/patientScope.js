import Patient from '../../modules/patients/models/Patient.js';
import AppError from '../utils/appError.js';

// Resolve the patient record linked to a patient account. Staff keep full
// access; patient accounts are limited to their own record in the modules that
// mount this middleware.
export const patientScope = async (req, res, next) => {
  if (req.user?.role !== 'patient') return next();

  try {
    const patient = await Patient.findOne({
      userId: String(req.user.id),
      isActive: true
    }).select('_id');

    if (!patient) {
      return next(
        new AppError('No patient profile is linked to this account', 403)
      );
    }

    req.patientScope = String(patient._id);
    return next();
  } catch (error) {
    return next(error);
  }
};

// True when the caller may read a record belonging to patientId.
export const canAccessPatient = (req, patientId) =>
  req.user?.role !== 'patient' ||
  String(patientId) === String(req.patientScope);
