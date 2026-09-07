---
id: AU-5
title: 'Fix Arr.hasSameValues to compare element multiplicities, not just membership'
status: In Progress
assignee: []
created_date: '2026-09-07 16:39'
updated_date: '2026-09-07 16:40'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'bc:core-back'
dependencies: []
priority: medium
type: bug
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`Arr.hasSameValues(arr1, arr2)` in `packages/core-back/src/domain/shared/arr.ts` only checks equal length plus membership of each element of `arr1` in `arr2`. It never counts repetitions, so `Arr.hasSameValues([1, 1, 2], [1, 2, 2])` returns `true` although the two arrays do not hold the same values (multiset {1:2, 2:1} vs {1:1, 2:2}). The JSDoc promises "same values, regardless of order". The existing spec only covers a duplicate shared by both sides (`[1,1,2]` vs `[1,2,1]`), so it never exposes the defect.

Fix: compare element counts (a Map of value -> count built from `arr1`, decremented while walking `arr2`; any miss or leftover means false). Keep the signature and the early length check. Add the counter-example as a failing test first.

Test command: pnpm --filter @aurorajs.dev/core-back test arr.spec.ts

Files to touch:
- packages/core-back/src/domain/shared/arr.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Arr.hasSameValues([1, 1, 2], [1, 2, 2]) returns false
- [ ] #2 Arr.hasSameValues([1, 1, 2], [1, 2, 1]) still returns true and every existing arr.spec.ts case still passes
- [ ] #3 A new spec case fails if the multiplicity check is removed
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
