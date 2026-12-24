// Appointment slot helpers. Bookings are quantized to 30-minute boundaries so
// overlapping ranges always share a deterministic slot key, enforced by a
// unique partial index at the database level.
const SLOT_MINUTES = 30;

const toMinutes = (time) => {
  const [hours, minutes] = String(time || '').split(':').map(Number);
  return hours * 60 + minutes;
};

const toTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

// Back-to-back slots (end === next start) do not overlap.
const isOverlapping = (start1, end1, start2, end2) =>
  start1 < end2 && start2 < end1;

// times are validated HH:MM strings, so lexicographic comparison is chronological
const hasValidRange = (startTime, endTime) => startTime < endTime;

// Date-only values are stored as UTC midnight, so the day window must be UTC
// too; local setHours would shift the window in non-UTC timezones.
const dayRange = (date) => {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
};

const isoDay = (date) => new Date(date).toISOString().slice(0, 10);

// One key per 30-minute cell covered by [startTime, endTime).
const slotKeys = (doctorId, date, startTime, endTime) => {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  const keys = [];
  for (
    let minute = Math.floor(start / SLOT_MINUTES) * SLOT_MINUTES;
    minute < end;
    minute += SLOT_MINUTES
  ) {
    keys.push(`${isoDay(date)}|${String(doctorId)}|${toTime(minute)}`);
  }
  return keys;
};

export {
  SLOT_MINUTES,
  isOverlapping,
  hasValidRange,
  dayRange,
  isoDay,
  slotKeys
};
