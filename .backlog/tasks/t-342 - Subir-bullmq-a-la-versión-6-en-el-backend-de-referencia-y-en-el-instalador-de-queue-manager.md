---
id: T-342
title: >-
  Subir bullmq a la versión 6 en el backend de referencia y en el instalador de
  queue-manager
status: In Progress
assignee: []
created_date: '2026-10-30T11:36:00Z'
updated_date: '2026-10-30T20:07:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:queue-manager
dependencies:
  - T-170
priority: low
ordinal: 213001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el backend de referencia y el instalador de queue-manager usan bullmq 5 (backend/package.json:59, ^5.79.0). La versión latest en npm es la 6.5.1 y la rama 5 solo recibe parches (dist-tag release-v5.x). Con la 6, el portal no compila: Queue.client ya no existe en el tipo (business-partner-portal-purchase-invoice-archive-notice-guard.service.ts:43 y :70, TS2339).
Evidencia: prueba de arranque de T-170 (2026-10-30). Un catalyst add queue-manager sin versión instaló bullmq 6.5.1 y el backend falló. T-170 fija el instalador a ^5.79.0 y @bull-board/api ^8.0.1, las versiones de referencia. @nestjs/bullmq y @bull-board/api ya aceptan bullmq ^6 en sus peer dependencies.
Hecho cuando: el backend de referencia y el instalador de queue-manager usan bullmq 6, el backend compila y sus pruebas pasan, y una aplicación creada con catalyst new y los paquetes de queue-manager, sap-integration y business-partner-portal compila con la 6.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 backend/package.json declara bullmq ^6 y @bull-board/api en una versión compatible con la 6
- [ ] #2 Los dos usos de Queue.client del guard de avisos de archivado usan la API de la 6 y sus pruebas pasan
- [ ] #3 Las colas y los workers de sap-integration y business-partner-portal pasan sus pruebas con la 6
- [ ] #4 El instalador de queue-manager fija las mismas versiones que backend/package.json y su prueba lo comprueba
- [ ] #5 scaffold-build-check.yml pasa en verde con la 6
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
