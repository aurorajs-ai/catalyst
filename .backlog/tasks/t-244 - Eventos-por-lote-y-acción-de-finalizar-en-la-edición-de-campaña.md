---
id: T-244
title: Eventos por lote y acción de finalizar en la edición de campaña
status: In Progress
assignee: []
created_date: '2026-10-06 12:25'
updated_date: '2026-10-06 12:25'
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
- [ ] #1 La lista de lotes incrustada en la edición de campaña muestra una columna «Eventos» con icono y el número de eventos del lote
- [ ] #2 El contador cambia de color cuando el lote tiene al menos un evento en estado IN_PROGRESS
- [ ] #3 Al pulsar el icono se abre un diálogo «Eventos - <código del lote>» con los eventos de ese lote, ordenados por inicio ascendente
- [ ] #4 En el diálogo, los eventos IN_PROGRESS muestran la acción de finalizar, que usa FinishEventFlowService (peso solo si el proceso lo exige, después el motivo)
- [ ] #5 Tras finalizar desde el diálogo se refrescan la tabla del diálogo, la lista de lotes con su contador y la cabecera de la campaña (totales y estado)
- [ ] #6 El listado global de eventos muestra la acción de finalizar en los eventos IN_PROGRESS y refresca la lista tras finalizar
- [ ] #7 El comentario de FinishEventFlowService describe sus consumidores reales
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
