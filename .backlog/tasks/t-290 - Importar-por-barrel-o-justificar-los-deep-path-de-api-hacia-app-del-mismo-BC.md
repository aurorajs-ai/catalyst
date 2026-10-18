---
id: T-290
title: Importar por barrel o justificar los deep-path de @api hacia @app del mismo BC
status: Done
assignee: []
created_date: '2026-10-18 20:10'
updated_date: '2026-10-18 22:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
dependencies: []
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
- [x] #1 Cada uno de los 25 imports pasa a barrel o queda como deep-path con un comentario que explica el ciclo que evita
- [x] #2 La prueba app.e2e arranca el AppModule completo en verde tras el cambio
- [x] #3 pnpm hr:lint-barrels ya no lista ninguno de los imports que pasaron a barrel
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-10-18, rama task/T-290, commit a1dbc93ee):
- AC1: los 25 imports pasan a barrel; no queda ningún deep-path. Se rompió el ciclo entre el barrel shared del BC y el barrel shared de purchase-invoice-header (6 imports intra-BC a fichero hoja). El único import hoja que protege un ciclo medido (identification.service → rules-evaluation) lleva su comentario.
- AC2: sonda app.e2e (pnpm test:e2e test/app.e2e-spec.ts) en verde sobre el estado final.
- AC3: pnpm hr:lint-barrels no lista ninguno de los 25 imports.
- Suite completa del backend: 5625 en verde; 1 fallo previo en main y ajeno (aurora-field-schemas.spec.ts espera 98 agregados y hay 102).
- Revisión: judgment-day (juez único + 2 re-juicios) y /code-review medium; hallazgos verificados y corregidos.

PR: https://github.com/avvale/aurora-catalyst/pull/477

## Registro de ejecución

- **Modo:** supervisada — etiqueta `mode:supervised` del triaje; el cambio exigía medir el arranque con la sonda app.e2e
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #477
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 22:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
