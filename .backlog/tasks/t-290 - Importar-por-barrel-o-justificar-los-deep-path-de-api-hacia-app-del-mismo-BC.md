---
id: T-290
title: Importar por barrel o justificar los deep-path de @api hacia @app del mismo BC
status: To Do
assignee: []
created_date: '2026-10-18 20:10'
updated_date: '2026-10-18 20:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
dependencies:
  - T-276
references:
  - T-235
priority: low
type: chore
ordinal: 162001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: 24 imports de `@api/<bc>` (módulos y seeders) hacia ficheros internos de `@app/<bc>` del mismo BC, más un spec de `@aurora/modules/authentication`, siguen avisando en `pnpm hr:lint-barrels` (HR-BARRELS-005). Varios son deliberados: evitan un ciclo de barrel que deja un provider `undefined` al arrancar NestJS (comentario en `business-partner-portal.module.ts:65`). Pasarlos a barrel sin medir puede romper el arranque, y ni `tsc` ni los tests unitarios lo detectan.
Evidencia: medido en T-235 (2026-10-18). 19 en `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`, 2 en `reporting.module.ts`, 2 en `reporting.seeder.ts`, 1 en `iam.module.ts` y 1 en `local-provider-cache-invalidation.spec.ts` (el subscriber `iam-account-updated-cache-invalidator` no está en ningún barrel).
Hecho cuando: cada import pasa a barrel con la prueba `app.e2e` en verde, o queda como deep-path con su porqué medido.

Test command: pnpm --filter aurora-back test src/@api/

Files to touch:
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/reporting/reporting.module.ts
- backend/src/@api/reporting/reporting.seeder.ts
- backend/src/@api/iam/iam.module.ts
- backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider-cache-invalidation.spec.ts
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/index.ts
- backend/src/@app/reporting/
- backend/src/@app/iam/account/index.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada uno de los 25 imports pasa a barrel o queda como deep-path con un comentario que explica el ciclo que evita
- [ ] #2 La prueba app.e2e arranca el AppModule completo en verde tras el cambio
- [ ] #3 pnpm hr:lint-barrels ya no lista ninguno de los imports que pasaron a barrel
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
