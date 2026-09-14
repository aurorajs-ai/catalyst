---
id: T-69
title: Rellenar retroactivamente el «Registro de ejecución» de las tareas cerradas
status: In Progress
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 10:51'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
  - T-68
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la fase 0 necesita registros reales, pero reconstruir los ocho campos de todas las tareas cerradas es caro y en su mayoría redundante. Cinco de los ocho campos ya son computables desde el disco; solo tres exigen leer el historial.

Evidencia (medido el 2026-09-14): 67 tareas en Done; 27 tienen `.backlog/.dispatch/<id>/intento-N`. De esas 27, 20 cerraron con un intento, 5 con dos y 2 con tres. Lo que NO está en ningún log es el coste humano: rondas de corrección, intervenciones y arreglos posteriores al merge. Las cifras son una foto: el tablero lo operan varios agentes a la vez, así que el alcance se define por regla, no por número.

Alcance: toda tarea en Done que tenga carpeta `.backlog/.dispatch/<id>/intento-N` y cuyas notas aún no lleven el bloque. Las supervisadas quedan fuera a propósito — no dejaron evidencia estructurada, así que reconstruir sus campos sería recordar, y la sección 12 de `catalyst-backlog` prohíbe estimar. La comparación headless/supervisada se apoya en las supervisadas NUEVAS, que ya escriben su registro al cerrar (T-67 es la primera).

Los ocho campos se escriben con dos orígenes distintos:

- Derivados del disco, sin juicio: resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente y modo. Se obtienen con `buildExecutionRecordBlock` (`scripts/backlog/close.ts`, T-68), la misma función que usa el reconciliador al pasar a Done — alimentada desde la carpeta de intento, nunca reimplementada.
- Leídos del historial, con juicio: rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge. Salen de los comentarios de la tarea, de la conversación de la PR y de las PRs posteriores que la referencian.

La detección de «ya tiene bloque» usa `hasExecutionRecordBlock` sobre la sección de notas, no un grep del fichero entero: el título o la descripción pueden mencionar el encabezado.

Hecho cuando: cada tarea del alcance lleva el bloque completo, con los cinco campos mecánicos derivados y los tres de juicio leídos o marcados como desconocido.

Modo: supervisada. Edita muchas tareas del tablero con backlog task edit, y el tablero vive solo en el checkout principal (`scripts/backlog/README.md`, «On-disk data layout»): ningún slot del despachador puede escribirlo. No se encola.

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Toda tarea en Done con carpeta de intento y sin bloque previo lleva el bloque de ocho campos; ninguna otra tarea se toca
- [ ] #2 Los cinco campos mecánicos (resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente, modo) salen de buildExecutionRecordBlock alimentada desde la carpeta de intento, no se escriben a mano tarea por tarea
- [ ] #3 Los tres campos de juicio (rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge) citan su fuente: comentario, conversación de la PR o PR posterior
- [ ] #4 Ningún campo se estima: sin rastro se escribe desconocido, y sin carpeta ni PR la Fuente es sin evidencia
- [ ] #5 El bloque no se duplica: una tarea cuyas notas ya lo lleven (hasExecutionRecordBlock) se deja intacta
- [ ] #6 Los casos cuyo valor no encaje en la enumeración de un campo se listan aparte en las notas de esta tarea, con la tarea y el caso; no se amplía ninguna enumeración desde aquí
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 10:47
---
Bloqueado: la tarea declara ".backlog/tasks/", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

created: 2026-09-14 10:51
---
Respuesta al bloqueo: la tarea nunca debió encolarse. Es supervisada por diseño — el tablero vive solo en el checkout principal y ningún slot puede escribirlo —, así que quitar la línea de Files to touch no la haría despachable. Corregido en la revisión del 2026-09-14: alcance por regla en lugar de cifras (ya eran 27, no 26), dependencia de T-68 y derivación con buildExecutionRecordBlock/hasExecutionRecordBlock. Se trabaja en sesión interactiva.
---
<!-- COMMENTS:END -->
