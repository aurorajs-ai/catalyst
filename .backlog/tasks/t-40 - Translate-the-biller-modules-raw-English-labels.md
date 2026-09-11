---
id: T-40
title: Translate the biller module's raw English labels
status: In Progress
assignee: []
created_date: '2026-09-09 22:24'
updated_date: '2026-09-11 06:11'
labels:
  - 'tier:minor'
  - 'lane:local'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-39
priority: low
type: chore
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Every English label of the biller/customer module is still the raw key: `TaxId`, `PostalCode`, `BillingCycle`, `RegisteredAt`, `DeregisteredAt`, `IsBillingFailureSimulated`. The English panel renders camelCase identifiers where a human label belongs.

Surfaced while laying out the customer form (T-39): the new section header reads "Simulation (demo)" and the control right under it reads "IsBillingFailureSimulated".

Check the other biller modules (tariff, device, transit, service, charge) for the same gap while in the file, but keep the change to `en.json` only.

Note on BR-BILLER-005: the rule requires the panel to label `isBillingFailureSimulated` visibly as a demonstration control. The section title added by T-39 already satisfies it in English; a proper label for the control itself reinforces it.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No multi-word camelCase key under the biller scope of en.json keeps its own identifier as its value. Single-word keys (Code, Name, Status, Email, Period) keep their current value: that is the repo convention for base English labels, not a defect.
- [ ] #2 IsBillingFailureSimulated reads as a human label naming it a demo control
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Edit frontend/public/i18n/biller/en.json: translate every multi-word camelCase key under the biller scope to a human-readable English label, leave single-word values untouched, make IsBillingFailureSimulated name it a demo control; then run pnpm --filter aurora-front test.
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 21:24
---
crash
Rama: task/T-40
Log: .backlog/.dispatch/T-40/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-11 06:07
---
Attempt 1 hit the local lane's 30-minute timeout with zero edits. Cause: acceptance criterion #1 was impossible as written — 160 of the 293 biller values equal their own key, and most are correct English labels (Code, Name, City, Email). Criterion #1 is now rewritten. The real defect is the 90 multi-word camelCase keys across all biller modules. Translate only those; leave every single-word value untouched. The local lane denies awk and node -e: do not measure with them, just edit the file.
---
<!-- COMMENTS:END -->
