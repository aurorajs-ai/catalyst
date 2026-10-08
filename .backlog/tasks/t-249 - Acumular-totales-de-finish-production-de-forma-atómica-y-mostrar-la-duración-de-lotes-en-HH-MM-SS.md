---
id: T-249
title: >-
  Acumular totales de finish-production de forma atómica y mostrar la duración
  de lotes en HH:MM:SS
status: In Progress
assignee: []
created_date: '2026-10-08 08:00'
updated_date: '2026-10-08 08:00'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
priority: medium
type: bug
ordinal: 120001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: finish-production acumula peso y duración en position y header con leer-modificar-escribir y sin transacción. Dos cierres simultáneos, o un cierre y una edición de evento, pierden una suma; un fallo a mitad deja los totales descuadrados. Además, el listado de lotes (position) muestra totalDuration en segundos.
Evidencia: TODO en production-planning-finish-production-production-order-position-event.handler.ts; el handler de edición (update-...-by-id.handler.ts) ya usa incrementAccumulators dentro de una transacción.
Hecho cuando: finish-production usa incrementAccumulators en una sola transacción y la columna de duración de lotes muestra HH:MM:SS.

Test command: pnpm --filter aurora-back test src/@app/production-planning/production-order-position-event/

Files to touch:
- backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/production-order-position.columns.ts
- cliter/production-planning/business-rules/production-order-header.md
- cliter/production-planning/business-rules/production-order-position.md
- cliter/production-planning/business-rules/production-order-position-event.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 finish-production suma peso y duración en position y header con incrementAccumulators (SET col = COALESCE(col,0) + delta), sin leer el valor previo
- [ ] #2 El cierre del evento, las sumas de position y header y el cambio de estado van en una sola transacción; si una escritura falla, ninguna persiste
- [ ] #3 El evento de live-push se emite después del commit
- [ ] #4 La columna totalDuration del listado de position muestra HH:MM:SS con formatSecondsAsHms, igual que header y event
- [ ] #5 BR-PROD-HEADER-004 y sus referencias describen la acumulación atómica
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
