---
name: wire-frontend-view
description: Add or change a workspace view in the buildless frontend (public/app.js and public/workspace.js) and keep the frontend coverage tests passing. Use when exposing a backend resource or action in the browser UI.
---

# Wire a Frontend View

The frontend is plain JavaScript with no build step. `public/workspace.js` loads
before `public/app.js`.

## Steps

1. **Add or edit the view config** in the `configs` object in `public/app.js`:
   ```js
   <view>: {
     title, subtitle, endpoint, key,
     create, roles, noPaging,
     filters: [field('search', 'Search', 'search')],
     fields: [required('firstName', 'First name')],
     columns: [['Label', row => plain(row.firstName)]]
   }
   ```
   Use the existing helpers `field`, `required`, `patientRef`, `doctorRef`,
   `note`, `person`, `badge`, `plain`, `date`, `amount`.
2. **Wire row actions** in `rowActions(row, index)` in `public/app.js` and handle
   them in `openAction(action, index)`. Every action must have a matching button
   and an endpoint that exists in the module routes.
3. **Put reusable UI pieces** (chart tabs, record pickers, list rows) in
   `public/workspace.js`, not inline in `app.js`. Keep the global-scope style:
   no `import`/`export` in browser files.
4. **Escape output.** Every value from the API must pass through `esc()` (or a
   helper that does) before it is interpolated into `innerHTML`.
5. **Guard async renders** with the existing `state.sequence` / `chartSequence`
   checks so stale responses cannot overwrite a newer view.
6. **Update tests** in `test/frontend.test.js`:
   - Add the view to the `schemas` map if it has a form.
   - Update the route-coverage expectations and row-action lists.
   - Add an assertion for any new behavior; do not weaken existing assertions.
7. **Run** `npm test`. The test boots the app and evaluates the frontend in a
   `vm` context with stubbed DOM nodes.
