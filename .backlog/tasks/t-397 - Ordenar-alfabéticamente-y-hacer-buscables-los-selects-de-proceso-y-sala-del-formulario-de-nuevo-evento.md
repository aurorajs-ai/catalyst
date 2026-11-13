---
id: T-397
title: >-
  Ordenar alfabéticamente y hacer buscables los selects de proceso y sala del
  formulario de nuevo evento
status: In Progress
assignee: []
created_date: '2026-11-12T22:13:00Z'
updated_date: '2026-11-13T18:01:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
milestone: m-24
dependencies:
  - T-396
priority: medium
type: enhancement
ordinal: 269001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el panel del operario, el formulario «Nuevo evento» muestra los procesos y las salas sin orden, y los dos selects no permiten buscar. Con muchas opciones, el operario tiene que recorrer la lista entera en el móvil.

Evidencia: petición del cliente (sesión de pulido T-396). El handler `ProductionPlanningGetProcessesProductionOrderPositionHandler` llama dos veces a `getProcessesService.main()` sin `order`; el resolver `production-dashboard.resolvers.ts` pide las salas sin `order`. Los selects son `hlm-select`, sin caja de búsqueda.

Hecho cuando: la base de datos devuelve procesos y salas ordenados por nombre, y los dos selects filtran por las opciones cuyo nombre empieza por el texto escrito.

Test command: pnpm --filter aurora-back test src/@app/production-planning/production-order-position/application/get-processes/

Files to touch:
- backend/src/@app/production-planning/production-order-position/application/get-processes/production-planning-get-processes-production-order-position.handler.ts
- frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.resolvers.ts
- frontend/src/app/domains/admin/apps/production-planning/production-dashboard/features/event-form-sheet.component.ts
- packages/cli/src/templates/backend/packages/production-planning/src/@app/production-planning/production-order-position/application/get-processes/production-planning-get-processes-production-order-position.handler.ts
- packages/cli/src/templates/frontend/packages/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las dos consultas de procesos del handler piden el orden por nombre ascendente en la base de datos, y un test lo comprueba
- [ ] #2 La consulta de salas del resolver del panel pide el orden por nombre ascendente
- [ ] #3 Los selects de proceso y de sala del formulario «Nuevo evento» tienen caja de búsqueda; al escribir «c» quedan solo las opciones cuyo nombre empieza por C, sin distinguir mayúsculas
- [ ] #4 Los selects mantienen los tamaños táctiles actuales (alto de 56 px y texto text-lg); «Sin sala» es el valor vacío del select de sala (placeholder y botón de borrar), no una opción de la lista — decisión del propietario tras la revisión: una opción centinela rompe la búsqueda o la selección con Enter en Spartan
- [ ] #5 Las copias espejo de packages/cli coinciden con el código (sin drift en publish.mjs)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
