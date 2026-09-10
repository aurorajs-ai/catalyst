---
id: T-54
title: Clear the 36 backend HR-BARRELS-003 deep-path imports
status: In Progress
assignee: []
created_date: '2026-09-10 21:45'
updated_date: '2026-09-10 22:29'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-45
priority: low
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
36 HR-BARRELS-003 findings sit on hand-written backend files that import another module by deep path instead of by its barrel. Measured on a clean main, 2026-09-10, with `pnpm hr:lint-barrels`. These are genuine violations: the rule applies, the barrel form is possible, and nobody fixed them.

Hygiene, not a blocker. The close runs the barrels linter scoped to the attempt's own changed files, so this debt only bites a task that touches one of these files. Split from T-45, which fixes a DIFFERENT problem in the same lint run (the rule misfires on Angular lazy routes).

The fix per finding: export the asset from the target module's `index.ts` (or from a bounded sub-barrel), then import through it. Case 4 of HR-BARRELS-003 in `cliter/harness-rules/barrels.md`.

WATCH FOR IMPORT CYCLES. A module barrel executes whole at runtime, so widening one can pull a supplier's services into a consumer's module graph — the failure HR-MODGRAPH-001 and HR-BARRELS-002 exist to prevent. Where the root barrel would drag too much, add a bounded sub-barrel instead (the `@aurora/modules/authentication/domain/ports` precedent). Six of these findings are exactly that shape: five `.spec.ts` files plus one resolver spec import `@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter`, and `AuthenticationModule` is a leaf that must not be dragged in through its root barrel.

Distribution: 28 findings in `@app/biller/billing-run` (imports of sibling `@app/biller/*` modules), 6 in the authentication-adapter shape above, 1 in `@app/business-partner-portal`, 1 in `@app/o-auth/flows`.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@api/queue-manager/flows/resolvers/
- backend/src/@api/storage-account/file-manager/controllers/
- backend/src/@app/biller/
- backend/src/@app/business-partner-portal/shared/services/
- backend/src/@app/o-auth/flows/application/get-jwks/
- backend/src/@aurora/modules/authentication/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm hr:lint-barrels reports zero HR-BARRELS-003 findings under backend/
- [ ] #2 Every fix goes through a module barrel or a bounded sub-barrel; no asset is re-exported from a root barrel that would drag a leaf module (HR-MODGRAPH-001)
- [ ] #3 pnpm --filter aurora-back test passes, and the backend boots (no DI cycle introduced by a widened barrel)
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
Fix 36 HR-BARRELS-003 deep-path imports (no logic change): 28 en @app/biller/billing-run y siblings, 6 en aurora-hub-consumer.adapter (nuevo sub-barrel acotado bajo authentication, sin tocar el barrel raiz), 1 en o-auth-get-jwks (redirigir al sub-barrel domain/ ya existente, preserva el aislamiento ESM/jest), 1 en business-partner-portal-iam-provisioning (el barrel del modulo ya exporta el repo). Delegado a un writer con el algoritmo de lint-barrels.ts inyectado. Gates: pnpm --filter aurora-back test, /code-review con checklist de conformidad, /security-review por tocar authentication y o-auth.
<!-- SECTION:PLAN:END -->
