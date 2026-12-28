---
id: T-249
title: >-
  Acumular totales de finish-production de forma atómica y mostrar la duración
  de lotes en HH:MM:SS
status: Done
assignee: []
created_date: '2026-10-08 08:00'
updated_date: '2026-10-08 08:33'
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
- blueprint/production-planning/business-rules/production-order-header.md
- blueprint/production-planning/business-rules/production-order-position.md
- blueprint/production-planning/business-rules/production-order-position-event.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 finish-production suma peso y duración en position y header con incrementAccumulators (SET col = COALESCE(col,0) + delta), sin leer el valor previo
- [x] #2 El cierre del evento, las sumas de position y header y el cambio de estado van en una sola transacción; si una escritura falla, ninguna persiste
- [x] #3 El evento de live-push se emite después del commit
- [x] #4 La columna totalDuration del listado de position muestra HH:MM:SS con formatSecondsAsHms, igual que header y event
- [x] #5 BR-PROD-HEADER-004 y sus referencias describen la acumulación atómica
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
Evidencia de los criterios de aceptación:
1. handler.ts: buildAccumulatorDeltas + positionRepository/headerRepository.incrementAccumulators; no se lee el total previo. Tests de deltas por proceso en handler.spec.ts.
2. db.transaction envuelve bloqueo, cierre, sumas y cascada; tests «runs every read and write on the transaction» y fallo sin escritura.
3. El emit va tras la transacción; test de emit tras commit y sin emit en fallo.
4. production-order-position.columns.ts: accessorFn con formatSecondsAsHms, igual que header/event.
5. BR-PROD-HEADER-004, BR-PROD-HEADER-009, BR-PROD-POSITION-001 y BR-PROD-EVENT-004 actualizadas; br:validate 0 errores, 0 avisos.

Ampliaciones aprobadas por el propietario en sesión: bloqueo FOR UPDATE del evento + 400 si no está IN_PROGRESS (doble cierre); WEIGHT_BUCKET_BY_PROCESS movido a shared/process.ts; specs principales de OpenSpec (realtime-dashboard y production-flows) editadas para reflejar el comportamiento; «Enunciado» de las reglas editado en el mismo sitio (corrección de descripción, no regla nueva).

Verificación: pnpm --filter aurora-back test src/@app/production-planning/ → 15 ficheros, 126 tests; typecheck del front limpio; Prettier limpio; espejo del packager sin cambios, test:packager 304/304. Revisión: judgment-day (1 juez + re-juicio, APROBADO) y /code-review medium.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #418
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-08 08:33
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
