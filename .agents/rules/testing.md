---
trigger: glob
globs:
  - "test/**/*.js"
description: Testing conventions for the node:test suite in HMS-Medico.
---

# Testing

- Tests use Node's built-in runner (`node:test`) with
  `node:assert/strict`. Run them with `npm test` (`node --test test/`).
- Tests must not require a live MongoDB. Stub Mongoose model statics
  (`find`, `findById`, `create`, `bulkWrite`, ...) or start an isolated HTTP
  server against `src/app.js`, as `test/frontend.test.js` does.
- When importing a local module from a computed path, pass
  `new URL(...).href` to `import()`. Do not use `fileURLToPath()`: Windows
  returns a `C:\...` path that the ESM loader rejects.
- Never weaken or delete an assertion to make a failing test pass. Fix the
  product code, or correct a genuinely wrong test and explain why.
- Add a regression test for every bug fix, especially for pagination math,
  filter fields, overlap checks, array appends, and money calculations.
- Keep tests deterministic: no real network calls, no wall-clock dependence
  where avoidable, and no writes to the shared database.
