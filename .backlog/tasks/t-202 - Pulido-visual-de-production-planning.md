---
id: T-202
title: Pulido visual de production-planning
status: Done
assignee: []
created_date: '2026-09-25 22:49'
updated_date: '2026-09-26 06:31'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
dependencies: []
type: chore
ordinal: 77001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales pequeños sobre las pantallas del BC production-planning, guiada en el navegador con el overlay de anotación (/polish). Cada retoque es Minor: 1–2 ficheros, sin catalyst generate y sin lógica nueva. Lo que sea mayor se convierte en una tarea nueva referenciada desde esta.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/
- backend/src/@app/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada retoque aceptado está anotado en las notas con su commit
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
c4f062c45 — production-dashboard: por debajo de md la lista de lotes y los eventos se apilan en vertical (lista a todo el ancho, alto máximo 45vh), la barra plegada pasa a horizontal y la cabecera gana gap-4.

18e885ca8 — production-dashboard: en móvil se ocultan título y subtítulo, y la lista de lotes pasa a un sidebar (hlm-sheet izquierdo) que abre un botón de la cabecera con el código del lote (text-xs, px-4); al elegir un lote el sidebar se cierra. Sustituye al apilado vertical de c4f062c45.

a50f7878c — event-list: por debajo de md, tarjetas con menos relleno, título 16px, contador 20px, botones h-12, producto/lote del título 14px y Sala/Equipo/Lote 12px.

Derivada T-203 (Medium, m-24): el panel del operador muestra los eventos de todos sus lotes vivos sin elegir lote; regla BR-PROD-EVENT-002. No es pulido visual, sale de esta sesión.

e3abdd876 — production-dashboard: en móvil el contenedor pierde su relleno lateral (hlm(listContainerClass('standalone'), 'px-0')); desde sm sigue sm:px-6.

457f00199 — production-dashboard: texto «Selecciona un lote…» centrado.

65f05082a — event-list: en tarjetas terminadas, Peso y Fin en una fila y el motivo (typeStop) debajo.

4d9a40945 — event-list: tabular-nums en el contador en vivo y la duración; font-mono resuelve a la fuente del sistema y el reloj oscilaba.

PR #328 a main: https://github.com/avvale/aurora-catalyst/pull/328. Tests acotados 20 ficheros / 221 en verde; prettier y hr:lint-barrels limpios. Overlay retirado del navegador (annotate-src borrado).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #328
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-26 06:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
