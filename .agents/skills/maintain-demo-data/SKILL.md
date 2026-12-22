---
name: maintain-demo-data
description: Safely add or change demo fixtures in src/seed/demoData.js and use the seed, remove, and reset commands. Use when the demo data, dashboard examples, or seeded records need updating.
---

# Maintain Demo Data

All fixtures live in `src/seed/demoData.js`. Every record has a deterministic
ID and seeding is idempotent.

## Steps

1. **Understand the IDs.** `oid(kind, n)` builds `"5eed" + 2-digit kind +
   18-digit counter`. Never change an existing ID or its `KIND` code; that would
   orphan references and leave old records behind on the next seed.
2. **Keep references valid.** `patientId`, `doctorId`, `appointmentId`,
   `recordId`, `testId`, and `drugId` must point at fixtures created in the same
   file. Cross-module values are strings.
3. **Use relative dates** via `day(offset)` so the demo always has past, current,
   and upcoming items. Do not hardcode calendar dates.
4. **Add a new collection** by importing its model, pushing
   `['label', Model, docs]` into `collections`, and including it in the
   relationship checks in `test/frontend.test.js` if the test maps it.
5. **Update README counts** in the Demo data section when fixtures change
   (the README states exact totals).
6. **Apply locally** (requires MongoDB):
   ```bash
   npm run seed
   npm run seed -- --remove
   npm run seed -- --reset --confirm=DATABASE_NAME
   ```
   `--reset` replaces only fixed demo IDs and keeps user-created records; it
   requires the database name from `MONGODB_URI`.
7. **Verify without a database:** `npm test` includes a test that stubs
   `Model.bulkWrite` and checks unique IDs plus patient/visit links.
8. **Never** run destructive database-wide commands. The scripts only touch
   fixed demo IDs by design.
