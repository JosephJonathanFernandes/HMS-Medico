# AGENTS.md

## Project

HMS-Medico is a hospital management system: a **modular monolith** with one
Node.js/Express process, one `package.json`, one MongoDB database, and a
buildless static frontend served by the same app.

- Stack: JavaScript ES Modules, Express 4, Mongoose 8, Joi; plain HTML/CSS/JS.
- Runtime: Node `>=18` (`package.json`); CI uses Node 20.
- Tests: Node's built-in `node:test` runner.
- Deploy: Vercel Express preset (`src/app.js` as one serverless function).

## Commands

```bash
npm install
npm start                   # prestart: start local DB (soft), then server
npm run dev                 # nodemon, same DB pre-step
npm test                    # node --test test/
npm run db:start            # start project-local MongoDB
npm run seed                # add missing demo records
npm run seed -- --remove    # remove only demo records
npm run seed -- --reset --confirm=DATABASE_NAME
npm run migrate:appointments  # backfill slot keys on legacy appointments
node --check src/server.js   # CI syntax check
```

No lint, typecheck, or build command exists; do not invent one. The gate is CI
in `.github/workflows/ci.yml`: `npm install`, `node --check src/server.js`,
`npm test`.

## Architecture

```text
public/                 Browser app (index.html, app.js, workspace.js, styles.css, favicon.svg)
scripts/                Local MongoDB + seed helpers
src/app.js              Express app: middleware, API routes, static frontend
src/server.js           Connects to MongoDB, then listens
src/config/db.js        Cached Mongoose connection + optional demo seeding
src/common/             Shared middleware, errors, services, async wrapper
src/modules/<name>/     Feature module: models/, controllers/, routes/, validators/
src/seed/demoData.js    Fixed-ID demo fixtures
test/                   Frontend and app tests (node:test)
```

The ten feature modules are `auth`, `patients`, `doctors`, `appointments`,
`emr`, `lab`, `pharmacy`, `billing`, `notifications`, and `admin`; each is
mounted under `/api/<module>` in `src/app.js`.

## Invariants

- Never commit `.env` or real secrets. Required: `MONGODB_URI`, `JWT_SECRET`.
  Optional: `PORT`, `NODE_ENV`, `LAB_MODE`, `SEED_DEMO`.
- Keep feature code in `src/modules/<name>/`; mount routers in `src/app.js` and
  document endpoints in the README API table.
- Controllers use `asyncHandler` and `AppError(message, status)`. Validate
  bodies with `validate(schema)`; it replaces `req.body` with Joi's converted
  output, so schemas must list every field a controller reads.
- Protect routes with `verifyToken`, then `authorize(...roles)`, matching the
  role matrix in `README.md`.
- Lists paginate with `skip = (page - 1) * limit` and return
  `{ status, results, total, page, data: { <collection> } }`. Soft deletes set
  `isActive: false`; list queries filter `isActive: true`.
- Cross-module references are string IDs (`patientId`, `doctorId`, ...), not
  Mongoose `populate` refs. Read-only cross-module lookups belong in
  `src/common/services/`.
- Appointment overlap protection relies on deterministic 30-minute `slotKeys`
  in `src/modules/appointments/utils/slotUtils.js` and a unique partial index;
  overlapping bookings must share at least one key.
- The frontend is buildless and hash-routed: load `workspace.js` before
  `app.js`, and `esc()` every API value before putting it in `innerHTML`.
- Demo records use fixed IDs in `src/seed/demoData.js`; seeding is idempotent
  and never overwrites user-created records.

## Gotchas

- `LAB_MODE=true` injects an admin identity into every API request. Never use it
  with real patient data or expose it publicly.
- `npm start` tries to start a project-local MongoDB for localhost URIs; it
  needs an existing install (`.local/mongodb` or `MONGOD_BINARY`) unless MongoDB
  is already running. For remote databases set `MONGODB_URI` (e.g. Atlas).
- Use `npm test`, not `node --test test/*.test.js`; some shells do not expand
  globs (notably Windows PowerShell).
- Tests must not need a live MongoDB: stub Mongoose statics or boot `src/app.js`
  on an ephemeral port (see `test/frontend.test.js`).

Detailed procedures live in `.agents/skills/`; domain conventions live in
`.agents/rules/`.
