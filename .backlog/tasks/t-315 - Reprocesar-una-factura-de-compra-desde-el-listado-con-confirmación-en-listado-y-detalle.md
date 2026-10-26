---
id: T-315
title: >-
  Reprocesar una factura de compra desde el listado, con confirmación en listado
  y detalle
status: Done
assignee: []
created_date: '2026-10-26 08:40'
updated_date: '2026-10-26 09:00'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
priority: medium
type: enhancement
ordinal: 190001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: para reprocesar una factura hay que abrir su detalle, y el botón «Reprocesar» del detalle lanza la acción sin pedir confirmación.

Evidencia: petición del dueño en sesión (2026-10-26); hoy solo frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts ofrece REPROCESS y lo ejecuta al pulsar.

Hecho cuando: el menú de acciones de cada fila del listado ofrece «Reprocesar» en los mismos estados que el detalle, y los dos sitios piden confirmación antes de llamar a la mutación.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-list-actions-cell.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El menú de acciones de una fila del listado muestra «Reprocesar» solo cuando flowActionsOf de esa fila incluye REPROCESS (IN_REVIEW y ERROR)
- [x] #2 Al elegir «Reprocesar» en el listado se abre un diálogo de confirmación; la mutación solo se llama al confirmar, y al cancelar no se llama
- [x] #3 Tras reprocesar desde el listado se muestra el aviso de éxito y la lista se recarga
- [x] #4 El botón «Reprocesar» del detalle abre el mismo tipo de diálogo de confirmación antes de llamar a la mutación
- [x] #5 Los textos del diálogo existen en es.json y en.json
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
Evidencia de los criterios: actions-cell.component.ts (getter canReprocess + spec de reutilización de celda); list.component.ts (diálogo #reprocessDialog, onConfirmReprocess con toast y refetch; specs de cancelar/confirmar); detail.component.ts (onFlowAction abre el diálogo solo para REPROCESS; specs); es.json/en.json (ReprocessConfirmTitle/Description). PR #533.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el dueño
- **Resultado del intento 1:** PR abierta (#533)
- **Rondas de corrección:** 1 — revisor: juez ciego + /code-review medium (computed congelado en la celda, selección borrada en vuelo, código generado fuera de región, test frágil del detalle)
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: decisión (vía directa, milestone)
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 09:00
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
