import mongoose from 'mongoose';
import Appointment from '../modules/appointments/models/Appointment.js';
import { seedDemoData } from '../seed/demoData.js';

let pending = null;

// Connects once and reuses the connection (important for serverless hosts,
// where the same instance handles many requests).
export const connectDb = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
  if (!process.env.MONGODB_URI) {
    return Promise.reject(new Error('MONGODB_URI is not set'));
  }
  pending ??= mongoose
    .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .then(async (m) => {
      // Ensure legacy appointment rows have slot keys before the unique index
      // is built. Never fail startup on migration or seeding errors.
      try {
        const { migrateAppointments } = await import(
          '../modules/appointments/utils/backfillSlotKeys.js'
        );
        const backfilled = await migrateAppointments(Appointment);
        if (backfilled) {
          console.log(`Backfilled slot keys on ${backfilled} appointments`);
        }
      } catch (err) {
        console.error('Appointment migration failed:', err.message);
      }

      // SEED_DEMO=true inserts any missing demo records. Seeding is idempotent
      // and only touches the fixed demo IDs, so it also repairs partial data.
      if (process.env.SEED_DEMO === 'true') {
        try {
          await seedDemoData();
          console.log('Demo data ready');
        } catch (err) {
          console.error('Demo seeding failed:', err.message);
        }
      }
      return m;
    })
    .catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
};

export const dbReady = () => mongoose.connection.readyState === 1;
