// Backfills deterministic 30-minute slot keys on existing appointments so the
// unique partial index can be created safely.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDb } from '../src/config/db.js';
import migrateAppointments from '../src/modules/appointments/utils/backfillSlotKeys.js';

try {
  await connectDb();
  const updated = await migrateAppointments();
  console.log(`Backfilled slot keys on ${updated} appointments.`);
} catch (err) {
  console.error('Appointment migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
