---
name: verify-changes
description: Run the repository's real verification steps (syntax check and node:test suite) after a change. Use before committing, when CI fails, or when asked to validate a fix.
---

# Verify Changes

This repo has no lint, typecheck, or build step. The gate is CI's two checks plus
the test suite.

## Steps

1. **Install only if needed:** run `npm install` when `node_modules/` is missing.
2. **Syntax-check the entry points you touched**, at minimum:
   ```bash
   node --check src/server.js
   ```
   Also run `node --check <file>` for each modified `.js` file.
3. **Run the test suite:**
   ```bash
   npm test
   ```
   This runs `node --test test/`. On Windows, do not run
   `node --test test/*.test.js`; the shell does not expand the glob. CI runs on
   Node 20 even though `package.json` allows Node 18+, so avoid APIs newer than
   Node 18.
4. **Attribute failures** by running one file at a time:
   ```bash
   node --test test/operations.test.js
   node --test test/frontend.test.js
   ```
   Fix the cause, not the assertion. If a test is genuinely wrong (for example,
   a Windows-only path bug), correct the test and explain why.
5. **For API changes, smoke-test the server** when a database is available:
   - Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.
     Set `LAB_MODE=false` when exercising real authentication.
   - Start MongoDB with `npm run db:start` (or use an Atlas URI).
   - Run `npm start`, open `http://localhost:3000`, and exercise the route
     (the README has curl examples).
   - Check `GET /health` and `GET /ready`.
6. **Report** exactly what passed and what could not be run (for example, no
   MongoDB binary in the checkout). Never claim a live test you did not run.
