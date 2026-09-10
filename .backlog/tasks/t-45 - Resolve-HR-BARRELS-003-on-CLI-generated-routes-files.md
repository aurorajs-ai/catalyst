---
id: T-45
title: Resolve HR-BARRELS-003 on CLI-generated routes files
status: In Progress
assignee: []
created_date: '2026-09-10 06:55'
updated_date: '2026-09-10 20:40'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-41
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
pnpm hr:lint-barrels exits 2 with five HR-BARRELS-003 findings in frontend/src/app/domains/admin/apps/tools/tools.routes.ts (lines 169, 176, 183, 190, 197), covering custom-field-entity, custom-field-definition and custom-field-option.

That file carries the @aurora-catalyst-generated header with @source cliter/tools, so the fix does NOT belong in the emitted file — the next catalyst generate would overwrite it. The linter already classifies these findings in a [generado] bucket and fails the whole run anyway. That is the real defect: a gate that always fires tells nobody anything, and it currently blocks the barrels lint for every branch, whether or not the branch touches routes.

Settle between the two real options with evidence, then implement the one chosen:

1. The routes template under packages/cli emits barrel imports, so generated code satisfies the rule like hand-written code does.
2. HR-BARRELS-003 does not apply to generated files, and the linter stops failing on the [generado] bucket.

Option 2 is cheaper and matches the proportionality principle — enforcement covers architectural integrity, not the shape of codegen output. Option 1 makes the generated tree consistent with the rule everyone else follows. Do not assume: decide with the reason recorded.

Caveat for the executor: scripts/harness-rules/ is in the dispatch guard's refused paths, so option 2 CANNOT be implemented by a dispatched worker. If the decision lands on option 2, report needs-guidance instead of editing there.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm hr:lint-barrels exits 0 on a clean checkout
- [ ] #2 The chosen option is recorded with its reason, next to the code that implements it
- [ ] #3 If the routes template changed, a regenerated tools.routes.ts imports through barrels and pnpm cli:test still passes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
