---
id: T-69
title: Rellenar retroactivamente el «Registro de ejecución» de las tareas cerradas
status: Queued
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 10:46'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la fase 0 necesita registros reales, pero reconstruir los ocho campos de las 65 tareas cerradas es caro y en su mayoría redundante. Cinco de los ocho campos ya son computables desde el disco; solo tres exigen leer el historial.

Evidencia (medido el 2026-09-14): 65 tareas en Done. 26 tienen `.backlog/.dispatch/<id>/` y 39 no. Contar los directorios `intento-N` ya da la fiabilidad del despacho (27 al primer intento, 9 con reintento) sin ningún registro. Lo que NO está en ningún log es el coste humano: rondas de corrección, intervenciones y arreglos posteriores al merge.

Alcance: SOLO las 26 tareas Done que tienen carpeta de intento. Las 39 supervisadas quedan fuera a propósito — no dejaron evidencia estructurada, así que reconstruir sus campos sería recordar, y el contrato de la sección 12 prohíbe estimar. La comparación headless/supervisada no se pierde: se apoya en las supervisadas NUEVAS, que ya escriben su registro al cerrar (T-67 es la primera).

Los ocho campos se escriben, pero con dos orígenes distintos:

- Derivados del disco, sin juicio: resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente y modo. Salen de `.backlog/.dispatch/<id>/intento-N` y de la PR.
- Leídos del historial, con juicio: rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge. Salen de los comentarios de la tarea, de la conversación de la PR y de las PRs posteriores que la referencian.

Hecho cuando: las 26 tareas llevan el bloque completo, con los cinco campos mecánicos derivados y los tres de juicio leídos o marcados como desconocido.

Modo: supervisada. Edita muchas tareas del tablero con backlog task edit, algo que un worker despachado no puede hacer.

Test command: pnpm test:backlog

Files to touch:
- .backlog/tasks/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las 26 tareas Done con carpeta de intento llevan el bloque de ocho campos; ninguna otra tarea se toca
- [ ] #2 Los cinco campos mecánicos (resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente, modo) se derivan de la carpeta de intento y de la PR, no se escriben a mano tarea por tarea
- [ ] #3 Los tres campos de juicio (rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge) citan su fuente: comentario, conversación de la PR o PR posterior
- [ ] #4 Ningún campo se estima: sin rastro se escribe desconocido, y sin carpeta ni PR la Fuente es sin evidencia
- [ ] #5 El bloque no se duplica: una tarea que ya lo tenga se deja intacta
- [ ] #6 Los casos cuyo valor no encaje en la enumeración de un campo se listan aparte en las notas de esta tarea, con la tarea y el caso; no se amplía ninguna enumeración desde aquí
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
