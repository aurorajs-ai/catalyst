---
id: T-56
title: The close treats an advisory barrels-lint status as a hard failure
status: In Progress
assignee: []
created_date: '2026-09-10 21:52'
updated_date: '2026-09-10 21:53'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-45
priority: medium
type: bug
ordinal: 59000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The barrels linter publishes a two-level exit contract, and the close ignores it: an advisory finding fails a dispatched attempt exactly like a blocking one.

THE CONTRACT. `computeExitCode` (scripts/harness-rules/lint-barrels.ts:787) returns 1 for a `blocking` finding and 2 for an `informational` one. `.husky/pre-commit` honours it explicitly (lines 73-82): exit 1 aborts the commit, and exit 2 prints "sin violaciones blocking" and lets it through, under the comment "Exit code 2 = solo avisos informativos (HR-BARRELS-003). No bloquea."

THE DEFECT. The close runs that same linter as one of its mechanical checks (`planMechanicalChecks`, close.ts:1299-1309) and the loop that evaluates the results fails the attempt on ANY non-zero status (dispatch.ts:1078, reason `format-lint-test-failed`). So the `Severidad` field of the rule catalog has no effect inside the close: `informational` and `blocking` are treated identically, and a whole frontier attempt is lost over an advisory notice. Measured 2026-09-10.

Note the asymmetry that makes this easy to miss: 1 is the HARDER code and 2 the softer one, the inverse of the usual convention. A reader who assumes "higher is worse" will read the current behaviour as correct.

SCOPE. Teach the close the contract that pre-commit already implements. The mechanical check is the natural place to carry it: a check declares which non-zero statuses are advisory, the planner sets that for the barrels lint (2), and the evaluation loop reports an advisory status in the attempt log without failing the attempt. A status the check does not declare advisory still fails, unchanged. Do NOT special-case the exit code inside the loop by number alone — the tolerance belongs to the check that owns the contract, so the next check added does not inherit it silently.

Only the barrels lint has such a contract today. Prettier and the task's own test command keep failing on any non-zero status.

OUT OF SCOPE: changing `computeExitCode`'s mapping, or the rule catalog's severities. `scripts/harness-rules/` is on the close's hard path list and cannot be touched by a dispatched worker. The contract is fine; the consumer is wrong.

This is the dispatcher's own source, so the PR is marked `harness-review` for a person to read. Warranted: the change makes the close TOLERATE a lint status, and a mistake here would silence a real blocking violation instead of a notice. That is what acceptance criterion 2 pins down.

Related: T-45 is the concrete case that exposed this — a task that merely touches a `*.routes.ts` file loses its attempt to exit 2. T-45 removes that particular finding; this task removes the class.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/dispatch.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A mechanical check whose exit status is declared advisory does not fail the attempt; the status is recorded in test.log with its label
- [ ] #2 An exit status the check does not declare advisory still fails the attempt with format-lint-test-failed; covered by a test for BOTH directions on the barrels lint (exit 1 fails, exit 2 passes)
- [ ] #3 Only the barrels lint declares an advisory status; Prettier and the task test command still fail on any non-zero status, asserted by a test
- [ ] #4 pnpm test:backlog passes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
