---
name: add-api-module
description: Scaffold or extend a backend feature module (model, validator, controller, routes) and mount it in the Express app. Use when adding a new API resource, endpoint, or business module to HMS-Medico.
---

# Add an API Module

Follow the existing module shape: `src/modules/<name>/{models,controllers,routes,validators}`.

## Steps

1. **Inspect a sibling module first.** Read the closest existing module, for
   example `src/modules/patients/` or `src/modules/billing/`, and mirror its
   file names and export style.
2. **Create the Mongoose model** at
   `src/modules/<name>/models/<Model>.js`:
   - Declare `timestamps: true`.
   - Add a `toJSON` method that deletes `__v` (and any secrets).
   - Add indexes for the filters used by list endpoints.
   - Keep cross-module links as `String` IDs (no `ref`/`populate`).
3. **Create the Joi validator** at
   `src/modules/<name>/validators/<name>Validator.js`:
   - Export a create schema and an update schema
     (`createSchema.fork([...required], field => field.optional())`).
   - Include every field the controller reads; `validate` replaces `req.body`
     with the converted value and strips unknown keys.
4. **Create the controller** at
   `src/modules/<name>/controllers/<name>Controller.js`:
   - Import `{ asyncHandler, AppError }` from `../../../common/index.js`.
   - Use `next(new AppError('...', 400|404|409))` for expected failures.
   - For lists: `const skip = (Number(page) - 1) * Number(limit);`, return
     `{ status: 'success', results, total, page, data: { <collection> } }`.
   - Use `findByIdAndUpdate(id, { isActive: false })` for soft deletes.
   - Mutate and `save()` arrays (prescriptions, lab orders) instead of replacing
     them.
5. **Create the routes** at
   `src/modules/<name>/routes/<name>Routes.js`:
   - `router.use(verifyToken)` first.
   - Order specific paths (for example `/tests/:id`) so they are not swallowed
     by `/:id` routes with the same method.
   - Apply `authorize(...roles)` and `validate(schema)` before controllers.
6. **Mount it** in `src/app.js`: import the router and add
   `app.use('/api/<name>', <name>Routes);` next to the other modules.
7. **Wire the frontend** if the resource needs a workspace page: use the
   `wire-frontend-view` skill.
8. **Document it**: add the endpoints and auth roles to the API table in
   `README.md`.
9. **Verify**: run the `verify-changes` skill (`node --check src/server.js`,
   `npm test`).
