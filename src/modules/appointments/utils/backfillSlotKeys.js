import Appointment from '../models/Appointment.js';
import { SLOT_MINUTES } from '../utils/slotUtils.js';

const normalize = (doc) => {
  if (Array.isArray(doc.slotKeys) && doc.slotKeys.length) return false;
  const [startHour, startMinute] = String(doc.startTime || '00:00').split(':').map(Number);
  const [endHour, endMinute] = String(doc.endTime || '00:00').split(':').map(Number);
  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;
  const day = new Date(doc.date).toISOString().slice(0, 10);
  const keys = [];
  for (
    let minute = Math.floor(start / SLOT_MINUTES) * SLOT_MINUTES;
    minute < end;
    minute += SLOT_MINUTES
  ) {
    const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
    keys.push(`${day}|${String(doc.doctorId)}|${time}`);
  }
  doc.slotKeys = keys;
  return true;
};

// Populates deterministic slot keys on legacy appointment rows so the unique
// partial index can be built without rejecting existing data. Safe to re-run.
export const migrateAppointments = async (Model = Appointment) => {
  let updated = 0;
  const cursor = Model.find({ slotKeys: { $exists: false } }).cursor();
  for await (const doc of cursor) {
    if (!normalize(doc)) continue;
    try {
      await doc.save({ validateBeforeSave: false });
      updated++;
    } catch (error) {
      // If a legacy record collides with an existing key, leave it unchanged
      // instead of failing startup. Existing rows remain readable.
      if (error.code !== 11000) throw error;
    }
  }
  return updated;
};

export default migrateAppointments;
