---
id: T-15
title: >-
  La rama del padre se deduce del identificador, y un padre interactivo no la
  tiene
status: Blocked
assignee: []
created_date: '2026-09-08 15:33'
updated_date: '2026-09-09 14:40'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-14
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`taskBaseBranch` (`scripts/backlog/guards.ts`) DEDUCE el nombre de la rama del padre a partir de su identificador: `task/<parentId>`. Nadie lee cual es la rama real del padre.

Un padre trabajado en una sesion interactiva no vive en `task/T-n`. Vive en una rama con nombre de conventional commit — `feat/...`, `fix/...`, `refactor/...` — porque asi lo manda la Worktree Gate del CLAUDE.md raiz. Por tanto `task/T-n` no existira nunca, y desde T-14 sus subtareas quedan bloqueadas de forma permanente por el guard 4b, pidiendo que una persona cree y empuje una rama que nadie va a crear.

Hallado por la revision adversaria de T-14 (defecto D10). Es PREVIO a T-14: `resolveBaseBranch` ya deducia el mismo nombre. T-14 solo adelanta el sintoma, de una ejecucion de worker gastada a un bloqueo inmediato, que es una mejora pero no la causa.

La salida no esta decidida y por eso esta tarea no trae plan. Al menos tres caminos, todos con coste:
1. Registrar la rama real del padre en el tablero, en un campo propio, y leerla en lugar de deducirla.
2. Buscar en el remoto una rama que contenga el identificador del padre, y fallar ruidoso si hay cero o mas de una.
3. Declarar que un padre con subtareas despachables SIEMPRE tiene rama `task/<id>`, y hacer que la sesion interactiva la cree al descomponer.

El camino 3 es el mas barato y el que menos maquinaria toca, pero convierte una convencion implicita en obligacion, asi que necesita consentimiento explicito.

NO ES DESPACHABLE. `scripts/backlog/` esta en `FORBIDDEN_PATHS` (`close.ts`) en los dos carriles: un worker no puede editar la maquinaria que lo juzga. Sesion interactiva.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La rama base de una subtarea se resuelve a partir de la rama REAL del padre, no de una deduccion de su identificador
- [ ] #2 Un padre trabajado en sesion interactiva, en rama feat/ o fix/, no bloquea a sus subtareas
- [ ] #3 Si la rama del padre no se puede determinar sin ambiguedad, el fallo es ruidoso y nombra las candidatas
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
BLOCKED before any code change. Verified: 'scripts/backlog/' is line 87 of FORBIDDEN_PATHS in close.ts, applied to both lanes (frontier via checkScope's else-branch, local via LOCAL_FORBIDDEN_PATHS spreading FORBIDDEN_PATHS). Both files this task names (scripts/backlog/guards.ts, scripts/backlog/guards.test.ts) fall under that path. Any diff here fails the close's scope check regardless of correctness -- this is not a permission gap, it is the harness refusing to let a dispatched worker edit the machinery that judges it. The task description states this explicitly: 'NO ES DESPACHABLE... Sesion interactiva.' It also leaves the actual fix undecided across three tradeoffs (store the parent's real branch on the board; search the remote for a branch containing the parent id and fail loud on 0 or 2+ matches; or mandate that a decomposable parent always owns branch task/<id>, created by the interactive session at decomposition time), and says option 3 needs explicit human consent since it turns an implicit convention into an obligation. No design decision exists for me to implement even if the path were open. status: needs-guidance -- this task must be worked in an interactive session by a person who can both edit scripts/backlog/ and choose among the three tradeoffs; a headless worker can do neither. Recommend the board move this to Blocked for human pickup rather than requeue.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 14:40
---
needs-guidance
I checked `close.ts`. `scripts/backlog/` is in `FORBIDDEN_PATHS`, line 87, for both lanes. Both files T-15 names, `guards.ts` and `guards.test.ts`, sit under that path. Any edit here fails the close, no matter how correct the code is.

The task text also states it directly: it is not dispatchable, and it needs an interactive session. It also leaves the fix undecided — three options, no chosen path, and one option needs explicit human consent.

I made no code change. I wrote these facts to the task notes.

status: needs-guidance — a person must work T-15 in an interactive session, because only that session can edit `scripts/backlog/` and choose among the three options.
Rama: task/T-15
Log: .backlog/.dispatch/T-15/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
