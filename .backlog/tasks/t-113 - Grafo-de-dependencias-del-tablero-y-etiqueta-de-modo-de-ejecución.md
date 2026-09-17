---
id: T-113
title: Grafo de dependencias del tablero y etiqueta de modo de ejecución
status: In Progress
assignee: []
created_date: '2026-09-17 11:12'
updated_date: '2026-09-17 17:56'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
  - 'mode:supervised'
dependencies: []
references:
  - T-112
  - T-110
priority: medium
type: feature
ordinal: 102500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el tablero no muestra en la consola qué tareas dependen de cuáles, nada detecta una dependencia que falta al crear una tarea, y ninguna etiqueta dice si una tarea puede ejecutarse sin persona. Una IA que mueva estados no tiene de dónde leerlo.

Evidencia: el 2026-09-16 y 17 se crearon T-106, T-108 y T-109 sobre las mismas dos plantillas del generador con dependencies vacío, y T-110 sobre la carpeta que las contiene. Se descubrió en una auditoría manual. El tablero de terminal no pinta dependencias ni en la tarjeta ni en el detalle, y Backlog.md 1.51.0 no tiene callback de creación. T-112 es la sonda que validó el pintado en texto plano.

Hecho cuando: existe una consulta siempre actual del orden, T-112 se regenera sola, una tarea supervisada no puede despacharse, y la skill enseña a detectar dependencias al crear una tarea.

Cambio OpenSpec: openspec/changes/add-backlog-dependency-graph-and-execution-mode

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- package.json
- .claude/skills/catalyst-backlog/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm backlog:graph imprime la lista plana de tareas abiertas: las listas y las que esperan, cada una con las tareas a las que espera
- [ ] #2 La pasada de mantenimiento regenera la descripcion de T-112 solo cuando el texto cambia, y un fallo en esa escritura no detiene el resto de la pasada
- [ ] #3 La cabecera de T-112 declara que la vista muestra solo enlaces declarados y que informa del orden sin autorizar a encolar
- [ ] #4 Una tarea mode:supervised que llega a Queued pasa a Blocked con un comentario que explica el motivo, y un test lo cubre
- [ ] #5 La skill catalyst-backlog documenta el paso de deteccion de dependencias al crear una tarea, la etiqueta mode y que una IA consulta el comando y no edita ni mueve T-112
- [ ] #6 El registro de skills esta regenerado tras editar la skill
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
