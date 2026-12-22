---
description: Run and diagnose the tests affected by the current changes
agent: test-debugger
---

Current changed files (including untracked):

!`git diff HEAD --name-only && git ls-files --others --exclude-standard`

$ARGUMENTS

Run the most relevant test files first (for example
`node --test test/frontend.test.js` when `public/` or `test/frontend.test.js`
changed), then run the full `npm test`. For each failure, identify the root
cause and fix product code rather than weakening assertions. Report the final
pass/fail counts.
