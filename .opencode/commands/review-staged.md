---
description: Review the staged diff for bugs, security issues, and missing tests
agent: reviewer
---

Review the staged changes in this repository.

Staged diff:

!`git diff --staged`

Use the diff plus the surrounding files to find logic bugs, security problems,
and missing regression tests. Report findings by severity as
`file:line - problem - suggested fix`. If nothing is staged, say so.

Additional focus from the user: $ARGUMENTS
