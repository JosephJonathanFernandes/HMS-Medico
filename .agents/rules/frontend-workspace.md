---
trigger: glob
globs:
  - "public/**/*.js"
description: Buildless frontend conventions for the HMS-Medico browser workspace.
---

# Frontend Workspace

- Browser files are concatenated global scripts, not ES modules: never use
  `import`/`export` in `public/`.
- `public/workspace.js` loads before `public/app.js` and provides shared helpers
  (`esc`, `person`, `badge`, chart tabs, record pickers). Put reusable components
  there; put view configuration and routing in `app.js`.
- Never interpolate API data into `innerHTML` without `esc()` (or a helper that
  escapes it). This includes names, notes, diagnoses, and error messages.
- A list view is a `configs.<view>` entry with `title`, `subtitle`, `endpoint`,
  `key`, `create`, `roles`, `filters`, `fields`, and `columns` (plus optional
  `noPaging` for catalogs). Row actions live in `rowActions()` and must be
  handled in `openAction()`.
- Every action's endpoint must exist in the corresponding backend router.
- Async view/chart renders must check `state.sequence` or `chartSequence` before
  writing to the DOM so stale responses cannot overwrite newer state.
- Escape hash-routed filters through the existing `route()` allow-list; do not
  forward arbitrary query keys to APIs.
- When a view or action changes, follow the `wire-frontend-view` skill.
