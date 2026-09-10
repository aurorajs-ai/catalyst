---
id: T-40
title: Translate the biller module's raw English labels
status: Blocked
assignee: []
created_date: '2026-09-09 22:24'
updated_date: '2026-09-10 21:24'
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
ordinal: 1000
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
- [ ] #1 No value under the biller scope of en.json equals its own key
- [ ] #2 IsBillingFailureSimulated reads as a human label naming it a demo control
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 21:24
---
crash
Rama: task/T-40
Log: .backlog/.dispatch/T-40/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
