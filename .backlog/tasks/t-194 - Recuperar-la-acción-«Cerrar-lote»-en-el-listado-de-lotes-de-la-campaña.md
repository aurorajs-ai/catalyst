---
id: T-194
title: Recuperar la acción «Cerrar lote» en el listado de lotes de la campaña
status: Done
assignee: []
created_date: '2026-09-24 21:11'
updated_date: '2026-09-24 22:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
documentation:
  - .backlog/docs/tradichem/doc-11 - PRD_aurora_production_planning.md
priority: medium
type: feature
ordinal: 69001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en catalyst no se puede cerrar un lote desde la pantalla. El backend expone close (BR-PROD-POSITION-005), pero el frontend no lo llama: la mutation se borró en el port por un payload incorrecto y no se sustituyó (production-order-position.graphql.ts:228).

Evidencia: el legacy (~/Projects/tradichem-pp-aurora, production-order-header-detail.component.ts:255 y :1127-1178) ofrece «Cerrar lote» en el menú de la fila solo si el lote está ON_HOLD, pide confirmación, muestra «Lote cerrado correctamente» y refresca la cabecera y el listado. Lote 2026/0003/1 en ON_HOLD sin forma de cerrarlo.

Hecho cuando: el menú de la fila de un lote ON_HOLD ofrece «Cerrar lote» y el cierre deja el lote y, si procede, la campaña en DONE en pantalla sin recargar.

Test command: pnpm --filter aurora-front test -- --include=src/app/domains/admin/apps/production-planning/production-order-position/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.graphql.ts
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/
- frontend/src/app/domains/admin/apps/production-planning/production-order-header/features/production-order-header-detail.component.ts
- frontend/public/i18n/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La acción «Cerrar lote» aparece en el menú de la fila solo cuando el lote está en ON_HOLD
- [x] #2 Al pulsarla se pide confirmación con el texto del legacy; cancelar no envía ninguna petición
- [x] #3 Al confirmar se envía la mutation close con el id del lote, con la forma real del schema (id: ID!): Boolean!
- [x] #4 Tras el cierre se muestra «Lote cerrado correctamente» y se refrescan el listado de lotes y la cabecera de la campaña
- [x] #5 Si el backend rechaza el cierre, se muestra el error y no cambia nada en pantalla
- [x] #6 Textos en es y en
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-194, commit 7a032330b):
1. Getter canClose en production-order-position-list-actions-cell.component.ts: ON_HOLD y permiso productionPlanning.productionOrderPosition.update (el mismo @Auth del resolver). Tests por estado, sin permiso y cambio de estado sobre la misma celda.
2. Diálogo de confirmación con los textos del legacy en production-order-position-list.component.ts; test de que abrir sin confirmar no envía la mutation.
3. closeProductionOrderPositionMutation con (id: ID!) en production-order-position.graphql.ts; test de las variables { id }.
4. Toast BatchClosed, paginated.refetch() y output positionClosed; la cabecera llama a shell.fetchForEdit (production-order-header-detail.component.ts). La acción se desactiva con cambios sin guardar en la cabecera, igual que Aprovisionar.
5. Si la mutation falla, no hay toast, ni refetch, ni emit (test); el error lo muestra GRAPHQL_ERROR_HANDLER.
6. BatchClosed, CloseBatch y CloseBatchConfirmation en frontend/public/i18n/production-planning/es.json y en.json.
Verificación: 74/74 tests del módulo, tsc --noEmit exit 0, judgment-day (1 juez + re-juicio: APROBADO), /code-review medium (1 hallazgo corregido). Sin probar en navegador: el ng serve del checkout principal no recompiló (ver sesión).

## Registro de ejecución

- **Modo:** supervisada — decisión de producto y revisión visual en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #316
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 22:22
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
