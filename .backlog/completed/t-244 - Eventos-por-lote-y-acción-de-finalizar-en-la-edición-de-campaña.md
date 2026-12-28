---
id: T-244
title: Eventos por lote y acción de finalizar en la edición de campaña
status: Done
assignee: []
created_date: '2026-10-06 12:25'
updated_date: '2026-10-06 14:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
dependencies: []
priority: medium
type: feature
ordinal: 115001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la edición de una campaña (production-order-header) no se ven los eventos de cada lote ni se puede finalizar un evento en marcha; el legacy sí lo permitía, y también finalizar desde el listado global de eventos.
Evidencia: legacy production-order-header-detail.component.ts:269-278 y :335-417; en Catalyst FinishEventFlowService (shared/dialogs) solo lo usa production-dashboard, y la celda de acciones del listado de eventos solo tiene editar y borrar.
Hecho cuando: cada lote muestra su contador de eventos (de color si hay uno en marcha), abre un diálogo con sus eventos y permite finalizar los que están en marcha; el listado global de eventos también permite finalizarlos.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/
- frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/
- frontend/src/app/domains/admin/apps/production-planning/production-order-header/features/production-order-header-detail.component.ts
- frontend/src/app/domains/admin/apps/production-planning/shared/dialogs/finish-event-flow.service.ts
- frontend/public/i18n/production-planning/en.json
- frontend/public/i18n/production-planning/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista de lotes incrustada en la edición de campaña muestra una columna «Eventos» con icono y el número de eventos del lote
- [x] #2 El contador cambia de color cuando el lote tiene al menos un evento en estado IN_PROGRESS
- [x] #3 Al pulsar el icono se abre un diálogo «Eventos - <código del lote>» con los eventos de ese lote, ordenados por inicio ascendente
- [x] #4 En el diálogo, los eventos IN_PROGRESS muestran la acción de finalizar, que usa FinishEventFlowService (peso solo si el proceso lo exige, después el motivo)
- [x] #5 Tras finalizar desde el diálogo se refrescan la tabla del diálogo, la lista de lotes con su contador y la cabecera de la campaña (totales y estado)
- [x] #6 El listado global de eventos muestra la acción de finalizar en los eventos IN_PROGRESS y refresca la lista tras finalizar
- [x] #7 El comentario de FinishEventFlowService describe sus consumidores reales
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
Evidencia de los criterios (juez de judgment-day, ronda 1, verificado por el orquestador):
- AC1: production-order-position.columns.ts (columna events con relation events) + production-order-position-events-cell.component.ts; spec del listado de lotes en modo embed.
- AC2: summarizePositionEvents (production-order-position.derive.ts) + hlmBadge variant default/secondary; events-cell spec.
- AC3: production-order-position-events-dialog.component.ts (título EventsDialogTitle) + modo embed de la lista de eventos (constraint productionOrderPositionId, orden startAt asc); event-list spec.
- AC4: actions cell con canFinish (IN_PROGRESS) + FinishEventFlowService.start; event-list spec (finalizar, cancelar, error).
- AC5: eventFinished -> onEventsChanged (refetch de lotes + positionsChanged) -> onPositionsChanged de la cabecera; position-list spec.
- AC6: onRequestFinish cableado también en modo standalone; event-list spec.
- AC7: comentario de FinishEventFlowService con sus consumidores reales.
Arreglos de revisión (ronda 1): breadcrumb solo en modo standalone (también en la lista de lotes, arreglo adyacente aprobado), finalizar bloqueado con cambios sin guardar en la cabecera, sin menú vacío, columnas sin importar features, primitivas Spartan en la celda del contador. Re-juicio: aprobado. Tests: 285/285; ng build limpio; test:packager 289/289.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con el dueño; requiere revisión visual
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** PR #410 (ancho del diálogo y desborde de la tabla)
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #409
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-06 14:22
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
