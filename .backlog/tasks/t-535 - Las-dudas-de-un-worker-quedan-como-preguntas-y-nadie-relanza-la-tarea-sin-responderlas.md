---
id: T-535
title: >-
  Las dudas de un worker quedan como preguntas y nadie relanza la tarea sin
  responderlas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-28T00:20:28Z'
updated_date: '2026-12-28T15:29:31Z'
field_updated_at:
  status: '2026-12-28T15:28:54.492Z'
  assignee: '2026-12-28T14:02:05.768Z'
  labels: '2026-12-28T11:41:15.482Z'
  content: '2026-12-28T15:29:31.208Z'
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
  - at: '2026-12-28T15:16:52Z'
    checked: {ac: [1, 2, 3, 4, 5, 6, 7], dod: [1, 2]}
  - at: '2026-12-28T15:16:59Z'
    checked: {dod: [4]}
  - at: '2026-12-28T15:28:54Z'
    from: In Progress
    status: Done
  - at: '2026-12-28T15:29:31Z'
    checked: {ac: [8], dod: [3]}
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
- [x] #1 Cuando un worker se detiene con una duda, cada pregunta queda registrada entera en la tarea, sin cortes, y la tarea pasa a Blocked
- [x] #2 Un intento que acaba en needs-guidance sin ninguna pregunta se distingue en el aviso de uno que sí la tiene
- [x] #3 Una tarea en Queued con preguntas sin responder no se lanza: pasa a Blocked con un aviso que nombra las preguntas pendientes
- [x] #4 El reintento recibe en su prompt cada pregunta con su respuesta
- [x] #5 En una sesión interactiva, la IA registra como pregunta la duda que deja abierta y no marca la tarea como lista mientras siga sin respuesta
- [x] #6 Comprobado con el programa real 2.1.0: preguntar, listar pendientes con --needs-feedback, responder y relanzar
- [x] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Evidencia de los criterios

- #1: `--ask-file` en `scripts/backlog/worker-edit.ts`; prueba con Backlog.md 2.1.0 real: pregunta de 6054 caracteres guardada entera y tarea en Blocked.
- #2: `openQuestionsNotice` en `scripts/backlog/close.ts`; el aviso dice «El worker se detuvo sin registrar ninguna pregunta».
- #3: guarda 2 (`open-questions`) en `scripts/backlog/guards.ts`; en la prueba real no hubo segundo lanzamiento.
- #4: `scripts/backlog/prompt.ts`; el prompt del reintento llevó la pregunta y su respuesta.
- #5: instrucción en `CLAUDE.md`, en la sección 10.1 de `catalyst-backlog` y en `/task`; ningún control la impone.
- #6: recorrido completo en un repositorio desechable con un worker simulado: preguntar, `--needs-feedback`, bloqueo, respuesta y reintento.
- #7: sin cambios (`br:check` y `hr:check`: 0 reglas afectadas; `harness` no tiene procesos).
- #8: pendiente; se revisa después de fusionar la PR.

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/` y `scripts/backlog/`, que el despachador no puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #48

- #8: actualizada, https://github.com/aurorajs-ai/docs/pull/72 (abierta; se fusiona después de https://github.com/aurorajs-ai/docs/pull/71).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T15:28:54Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
