---
id: T-85
title: >-
  Ocultar del menú los errores de facturación y mostrar los resueltos en el
  detalle
status: Done
assignee: []
created_date: '2026-09-14 13:58'
updated_date: '2026-09-14 17:15'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
priority: medium
type: enhancement
ordinal: 93500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la sección «Errores de facturación» del menú es una lista transversal de todas las ejecuciones, y en la PoC confunde más de lo que aporta. El panel del detalle ya enseña los errores de su ejecución, pero solo los NO resueltos, así que ocultar la sección dejaría el historial de errores ya resueltos sin ninguna pantalla.

Evidencia: `use-billing-run-polling.ts:184` pide `getUnresolvedErrors(id)`; la lista (`billing-run-error.columns.ts`) no filtra y muestra además `retriedAt`, `jobId` y `isResolved`. Decidido con el usuario el 2026-09-14: ocultar y compensar, no ocultar a secas.

Hecho cuando: la sección no aparece en el menú y el panel del detalle permite ver también los errores ya resueltos de esa ejecución.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/biller/biller.navigation.ts
- frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-errors.component.ts
- frontend/src/app/domains/admin/apps/biller/billing-run/data-access/use-billing-run-polling.ts
- frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run-control.service.ts
- frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-detail.component.ts
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La entrada BillingRunErrors no aparece en el menú y su ruta sigue siendo accesible por URL
- [x] #2 El panel del detalle muestra los errores resueltos de esa ejecución, distinguibles de los no resueltos
- [x] #3 El botón de reintentar sigue saliendo solo en errores no resueltos con cliente y con el permiso biller.billingRun.retryCustomer
- [x] #4 Un test cubre que un error resuelto se muestra y no ofrece reintento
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
## Registro de ejecución

- **Modo:** supervisada — el usuario pidió vía directa tras la recomendación de SDD
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #204
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 17:15
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
