---
description: Scaffold a new backend module for the given resource name
---

Create a new backend module named `$ARGUMENTS` (if that is empty, ask for the
name first). Follow the `add-api-module` skill:

1. Inspect the closest existing module under `src/modules/`.
2. Create `src/modules/$ARGUMENTS/models/`, `controllers/`, `routes/`, and
   `validators/` files with the standard Mongoose/Joi/Express patterns.
3. Mount the router in `src/app.js` under `/api/$ARGUMENTS`.
4. Add the README API table entries.
5. Run `node --check` on the new files and `npm test`.

Keep cross-module references as string IDs and do not add dependencies.
