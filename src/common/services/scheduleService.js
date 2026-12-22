import Doctor from '../../modules/doctors/models/Doctor.js';
import AppError from '../utils/appError.js';

const DAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
];

// A doctor can only be booked inside one of their published availability
// slots. Dates are stored as UTC midnight, so the weekday is read in UTC.
export const assertDoctorAvailable = async (doctorId, date, startTime, endTime) => {
  const doctor = await Doctor.findOne({ _id: doctorId, isActive: true }).select(
    'availability'
  );
  if (!doctor) throw new AppError('Doctor not found', 404);

  const day = DAYS[new Date(date).getUTCDay()];
  const slots = (doctor.availability || []).filter(
    (slot) => slot.day === day && slot.isAvailable !== false
  );
  const fits = slots.some(
    (slot) => slot.startTime <= startTime && slot.endTime >= endTime
  );

  if (!fits) {
    throw new AppError('Doctor is not available at this time', 409);
  }

  return doctor;
};

export default assertDoctorAvailable;
