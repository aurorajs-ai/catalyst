---
id: T-64
title: >-
  Resolve the derived-column strip vs null-element rejection conflict that
  reddens main
status: To Do
assignee: []
created_date: '2026-09-11 11:30'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
milestone: m-2
dependencies: []
references:
  - T-29
  - T-54
priority: high
type: bug
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`main` is RED and has been since 2026-09-09. Measured on a clean main, 2026-09-11: `pnpm --filter aurora-back test` reports 2232/2233, the single failure being `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:182` — "strips a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)".

THIS BLOCKS EVERY BACKEND TASK, not just the one that found it. The dispatcher's close runs each task's declared test command, and for a backend task that is the WHOLE suite. T-54 spent its three dispatch attempts and exhausted them against this failure, having changed nothing in `iam/account`. Until this is green, no backend attempt can close.

THE CAUSE, verified. Commit `b74abed68` (T-29, 2026-09-09) added null/undefined element rejection to `ArrayTypeHandler`. `dTenants` is `type: 'array'`, so a payload carrying `['tenant-a', null, 'tenant-b']` now raises `BadRequestException` from `sanitizeRecord`.

THE CONFLICT IS ONE OF ORDER, not of correctness. Two deliberate decisions collide:
- `iam-update-account-by-id.handler.ts:181-189` destructures `dApplicationCodes` / `dPermissions` / `dTenants` out of the payload. They are DERIVED OUTPUT columns that must never arrive from a client; the in-situ comment cites a production data-corruption incident on `dTenants` as the reason. The chosen behaviour is a SILENT strip.
- T-29's rule rejects a null element inside an array column, loudly, with a 400.
`@Sanitize` runs BEFORE the handler body, so the array rule sees the field first and the strip never happens. The practical consequence: a client turns a field that used to be ignored into a 400 just by putting a `null` in it.

WHAT WILL NOT WORK, already measured — do not spend the attempt re-discovering it. Declaring the three columns `readonly` is the obvious move and it does NOT restore the old behaviour: `sanitize-record.function.ts:86` REJECTS a readonly field (`buildReadonlyFieldRejectedMessage`), it does not strip it, so the response is still a 400 and the spec still fails. The generator does support `readonly` from the YAML (`property-mappers.ts:700`), and `cliter/iam/account.aurora.yaml` declares none today — so this would also be a schema-first change, not a hand edit: `iam-account.field-schema.ts` carries the `@aurora-catalyst-generated` header.

THE DESIGN IS OPEN — this is why the task is `path:sdd`. Weigh at least these, and decide WHICH behaviour is right before touching code:
- Strip the derived columns before `@Sanitize` sees them, so the handler's documented contract holds.
- Accept the new behaviour and rewrite the spec to assert the 400. Note what this concedes: a 400 confirms to a caller that the column exists, where the silent strip told them nothing. The production incident is the argument against.
- A third field-schema state ("present for output typing, stripped on input without error"). ARCHITECTURAL ARTIFACT GATE APPLIES: that is a new category in the field-schema contract. Present the case and WAIT for explicit human consent; never create it on your own initiative.

SECURITY GATE APPLIES. The diff touches input sanitization on a path whose own comment records a production data-corruption incident, and one candidate design changes what an unauthenticated caller can learn from an error. Run `/security-review` in fresh context before the tier's verification gate.

SCOPE DISCIPLINE. The 17 other assertions in that spec file pass. Whatever the design, do not weaken a passing assertion to make the failing one go green.

Test command: pnpm --filter aurora-back test

Files to touch:
- packages/core-back/src/modules/type-handlers/
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- backend/src/@app/iam/account/domain/iam-account.field-schema.ts
- cliter/iam/account.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm --filter aurora-back test is green on the branch: 2233/2233, with no assertion weakened or removed from iam-update-account-by-id.handler.spec.ts
- [ ] #2 The chosen behaviour for a client-supplied derived column is stated in one sentence and justified against the two rejected designs, including what each concedes to a caller probing for the column
- [ ] #3 A test covers the conflicting case directly: a derived column carrying a null element, asserting the chosen behaviour, and it fails if the behaviour is reverted
- [ ] #4 packages/core-back's own test suite passes, and no other module's sanitization behaviour changes silently (verified by the full backend suite above)
- [ ] #5 /security-review runs in fresh context and its confirmed findings are fixed
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
