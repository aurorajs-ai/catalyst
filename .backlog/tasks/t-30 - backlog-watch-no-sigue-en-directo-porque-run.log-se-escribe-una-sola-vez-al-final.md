---
id: T-30
title: >-
  backlog:watch no sigue en directo porque run.log se escribe una sola vez al
  final
status: Blocked
assignee: []
created_date: '2026-09-09 16:43'
updated_date: '2026-09-09 16:47'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-1
  - T-29
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El AC #7 de T-1 dice que pnpm backlog:watch <id> muestra EN DIRECTO el log renderizado del worker, y esta marcado como cumplido. El codigo de hoy no lo permite.

Medido el 2026-09-09 leyendo el codigo durante el run vivo de T-29:
- attempt.ts:168 es el UNICO sitio que llama a writeRunLog, y esta dentro de finish().
- sink.finish() tiene un solo llamante de produccion: entry.ts:646, despues de que el worker termine.
- onLine (attempt.ts) solo hace appendStreamLine. Durante el run existe stream.jsonl, no run.log.
- watch.ts:313 sigue run.log.

Consecuencia: mientras el worker trabaja, el watcher imprime "Tailing .../run.log ..." y nada mas. El fichero aparece de golpe al terminar el intento. Observado en T-29: 828 eventos y 1.9 MB de stream.jsonl a los 17 minutos, con run.log inexistente. La tarea parecia muerta.

Ademas el codigo se contradice con su propia documentacion. El comentario de cabecera de attempt.ts:10 afirma que "backlog:watch tails run.log LIVE, which is why createAttemptDir runs before...". Dejar los dos de acuerdo es parte del encargo.

Decidir e implementar una de las dos vias, con el motivo escrito:
(a) el sink renderiza de forma incremental a run.log segun llegan las lineas, y watch se queda como esta;
(b) watch renderiza stream.jsonl en vivo con el mismo renderStream, y run.log queda como artefacto final del intento.

Cuidado con el coste de la via (a): renderStream recibe hoy la coleccion entera en cada llamada, asi que una escritura por linea no puede volver a renderizar toda la sesion cada vez.

NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS para los workers de ambos carriles. Se trabaja en sesion interactiva, con TDD, code-review en contexto fresco, espejo del CLI regenerado y PR a main.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- packages/cli/src/templates/monorepo/scripts/backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Durante un intento vivo, pnpm backlog:watch <id> imprime las lineas nuevas segun el worker las produce, sin esperar al final del intento
- [ ] #2 El coste de renderizar no crece con el tamano del stream: no se vuelve a renderizar la sesion entera en cada linea nueva
- [ ] #3 Los comentarios de cabecera de attempt.ts y watch.ts describen el mecanismo real que quede, sin contradecirse
- [ ] #4 La verificacion incluye un intento vivo de verdad, no solo el fixture copiado a mano de tasks.md 3.20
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
needs-guidance: verified close.ts:76-91 (this worktree) — scripts/backlog/ is in FORBIDDEN_PATHS on BOTH lanes. This task's own description says NO despachable for exactly that reason (both Files to touch entries live under scripts/backlog/ and its CLI mirror). The dispatcher started a headless run anyway. Any diff I produce here will be refused at close. Hypothesis: this task should not have been queued for dispatch; it needs an interactive session per its own instructions, or the dispatcher's queue-admission check needs a path:direct + FORBIDDEN_PATHS guard. No code changed.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 16:47
---
needs-guidance
status: needs-guidance

T-30 tells the dispatcher not to run it. It says: "NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS para los workers de ambos carriles." I checked this claim. `close.ts:76-91`, in this worktree, lists `scripts/backlog/` in `FORBIDDEN_PATHS` for both lanes. The task's two "Files to touch" entries are `scripts/backlog/` and its CLI mirror, `packages/cli/src/templates/monorepo/scripts/backlog/` — `packages/cli/` is also in that list.

So any change I make here will fail at close, by design. The dispatcher started a headless run for a task that its own description marks as not dispatchable, for a reason the code confirms.

My hypothesis: a person must either release this task for an interactive session, as the task text asks, or fix a gap in the dispatcher's queue-admission check so a `path:direct` task naming `FORBIDDEN_PATHS` targets is never queued in the first place.

I made no code change. I appended this finding to the task's notes and stop here, per the rule that a gate needing a person ends the run.
Rama: task/T-30
Log: .backlog/.dispatch/T-30/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
