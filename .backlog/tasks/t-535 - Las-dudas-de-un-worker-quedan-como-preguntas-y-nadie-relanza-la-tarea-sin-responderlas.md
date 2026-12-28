---
id: T-535
title: >-
  Las dudas de un worker quedan como preguntas y nadie relanza la tarea sin
  responderlas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-28T00:20:28Z'
updated_date: '2026-12-28T14:02:05Z'
field_updated_at:
  labels: '2026-12-28T11:41:15.482Z'
  status: '2026-12-28T14:02:05.768Z'
  assignee: '2026-12-28T14:02:05.768Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
priority: medium
type: enhancement
ordinal: 407001
workflow_history:
  - at: '2026-12-28T14:02:05Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando un worker se detiene con una duda, la pregunta llega al tablero como un comentario libre, a veces cortada o ausente, y nada impide volver a lanzar la tarea sin responderla.
Evidencia: 20 intentos de 15 tareas acabaron en `needs-guidance`. En T-123 el comentario dice «pregunta truncada; ver el log del intento». En T-54 (intento 1) el comentario no contiene la pregunta. T-4 repite la misma pregunta en sus 3 intentos (`.backlog/.dispatch/T-4`).
Hecho cuando: cada duda queda entera como pregunta de la tarea (`backlog task ask`), una persona la responde (`backlog task answer` o el navegador) y el despachador no lanza una tarea con preguntas sin responder.

Reparto: la elección de una sola tarea va en sus preguntas; el acuerdo que guía trabajo futuro, en una decisión (T-534); lo que el código ya cumple, en una regla; el diseño de un cambio, en OpenSpec.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/skills/catalyst-backlog/
- .claude/commands/task.md
- CLAUDE.md
- openspec/changes/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cuando un worker se detiene con una duda, cada pregunta queda registrada entera en la tarea, sin cortes, y la tarea pasa a Blocked
- [ ] #2 Un intento que acaba en needs-guidance sin ninguna pregunta se distingue en el aviso de uno que sí la tiene
- [ ] #3 Una tarea en Queued con preguntas sin responder no se lanza: pasa a Blocked con un aviso que nombra las preguntas pendientes
- [ ] #4 El reintento recibe en su prompt cada pregunta con su respuesta
- [ ] #5 En una sesión interactiva, la IA registra como pregunta la duda que deja abierta y no marca la tarea como lista mientras siga sin respuesta
- [ ] #6 Comprobado con el programa real 2.1.0: preguntar, listar pendientes con --needs-feedback, responder y relanzar
- [ ] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
