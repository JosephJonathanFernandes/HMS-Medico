---
trigger: glob
globs:
  - "src/modules/**/*.js"
description: Backend module conventions for HMS-Medico controllers, routes, models, and validators.
---

# Backend Modules

- Keep each feature self-contained under `src/modules/<name>/` with
  `models/`, `controllers/`, `routes/`, and `validators/`. Mount its router in
  `src/app.js` under `/api/<name>`.
- Controllers are async and wrapped with `asyncHandler`. Signal expected
  failures with `next(new AppError(message, status))`; do not hand-roll error
  responses.
- Validate request bodies with `validate(schema)` before the controller. The
  middleware replaces `req.body` with Joi's converted value, so schemas must
  include every field the controller reads and controllers can trust numbers,
  dates, and trimmed strings.
- Route order matters: register literal paths such as `/drugs/low-stock` and
  `/patient/:patientId` before `/:id` routes using the same HTTP method.
- List endpoints must honor the pagination and response contract in
  `AGENTS.md`; coerce `page`/`limit` with `Number(...)` before using them.
- Store cross-module references as string IDs. Do not import another module's
  model to populate or cascade writes; modules talk through IDs. Read-only
  cross-module lookups (such as doctor availability before booking) belong in
  `src/common/services/`.
- Status transitions belong in the controller (for example, a lab result marks
  an order `completed`; a cancelled record cannot be paid or completed).
- After changing a module, use the `verify-changes` skill.
