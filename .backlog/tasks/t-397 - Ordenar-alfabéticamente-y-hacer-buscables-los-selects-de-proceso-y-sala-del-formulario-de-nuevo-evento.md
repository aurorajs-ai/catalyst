---
id: T-397
title: >-
  Ordenar alfabéticamente y hacer buscables los selects de proceso y sala del
  formulario de nuevo evento
status: Done
assignee: []
created_date: '2026-11-12T22:13:00Z'
updated_date: '2026-11-13T18:59:00Z'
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
- [x] #1 Las dos consultas de procesos del handler piden el orden por nombre ascendente en la base de datos, y un test lo comprueba
- [x] #2 La consulta de salas del resolver del panel pide el orden por nombre ascendente
- [x] #3 Los selects de proceso y de sala del formulario «Nuevo evento» tienen caja de búsqueda; al escribir «c» quedan solo las opciones cuyo nombre empieza por C, sin distinguir mayúsculas
- [x] #4 Los selects mantienen los tamaños táctiles actuales (alto de 56 px y texto text-lg); «Sin sala» es el valor vacío del select de sala (placeholder y botón de borrar), no una opción de la lista — decisión del propietario tras la revisión: una opción centinela rompe la búsqueda o la selección con Enter en Spartan
- [x] #5 Las copias espejo de packages/cli coinciden con el código (sin drift en publish.mjs)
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
Evidencia de los criterios:
- #1: el handler pasa order [{ field: 'name', dir: 'asc' }] en las dos llamadas a getProcessesService.main; el .handler.spec.ts lo comprueba en las tres ramas (fallan sin el orden). pnpm --filter aurora-back test get-processes/: 3 passed.
- #2: production-dashboard.resolvers.ts pide las salas con query.order por name asc; production-dashboard.resolvers.spec.ts comprueba las variables de Apollo.
- #3: proceso y sala son hlm-combobox con comboboxStartsWithFilter (collator sensitivity 'base'); event-form-sheet.component.spec.ts: «c» deja Charging/Cleaning y «an» deja solo Annex.
- #4: inputs h-14 + [&_input]:text-lg, opciones min-h-14 text-lg; «Sin sala» es placeholder + botón de borrar (showClear, size-10 en móvil); tests de borrar → roomId null. Comprobación visual hecha por el propietario en el navegador.
- #5: copias de packages/cli idénticas (cmp); node scripts/packager/publish.mjs sin drift.
Verificación: judgment-day (1 juez, 4 rondas: sentinel de «Sin sala» escrito en la caja, test que lo ocultaba, Enter sobre «Sin sala», botón de borrar pequeño — todo resuelto) + /code-review medium. Frontend: 49 tests del panel en verde; tsc limpio; Prettier limpio en los ficheros tocados.

PR: https://github.com/avvale/aurora-catalyst/pull/705

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea; trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #705
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-13T18:59:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
