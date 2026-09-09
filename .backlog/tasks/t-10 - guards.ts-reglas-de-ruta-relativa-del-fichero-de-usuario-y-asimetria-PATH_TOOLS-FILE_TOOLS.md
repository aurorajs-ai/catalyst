---
id: T-10
title: >-
  guards.ts: reglas de ruta relativa del fichero de usuario y asimetria
  PATH_TOOLS/FILE_TOOLS
status: Blocked
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-09 14:35'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-1
priority: low
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restos del judgment-day del dispatcher (2026-09-07, ESCALATED tras 12 rondas) en la composicion de permisos de guards.ts. Exposicion nula en esta maquina (el fichero de settings del usuario tiene 0 reglas allow), por eso quedo aplazado.

1. Una regla de ruta RELATIVA del fichero de usuario, por ejemplo Edit(Documents/**), se lee como cubierta por la concesion del carril Edit(./**) y no se deniega ni se bloquea, aunque apunta fuera del slot. Los globs de ancestro (../**, ~/**) caen en un deny que revocaria la propia Edit(./**) del slot. Arreglo: resolver la regla contra la ruta del slot; una regla de ruta del fichero de usuario solo se considera cubierta por una concesion desnuda.
2. Asimetria PATH_TOOLS frente a FILE_TOOLS entre la comprobacion de la fuente de usuario y la escalada; redaccion del comentario de conflicto (permissionConflictComment) para la rama de la fuente de usuario.
3. Tests: afirmar la clase de conflicto en el caso Edit desnudo del fichero de usuario; cubrir Read y Write en los bucles de FILE_TOOLS.

NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS. Sesion interactiva, TDD, code-review. Referencia: notas de T-1, seccion Judgment Day.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
- packages/cli/src/templates/monorepo/scripts/backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una regla Edit(<ruta relativa>/**) del fichero de usuario ya no se lee como cubierta por Edit(./**): se deniega o bloquea el lanzamiento
- [ ] #2 Un glob de ancestro (../**, ~/**) no produce un deny que revoque Edit(./**) del slot
- [ ] #3 Tests cubren Read y Write en los bucles de FILE_TOOLS y la clase de conflicto del Edit desnudo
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
Bloqueo confirmado: FORBIDDEN_PATHS en scripts/backlog/close.ts:87 incluye 'scripts/backlog/'. Cualquier edicion de guards.ts/guards.test.ts en este despacho headless hara fallar el scope-check del close (violatingFiles). La propia descripcion de la tarea ya lo advierte: 'NO despachable'. Se necesita sesion interactiva humana para este trabajo, no un worker headless.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 14:35
---
needs-guidance
**status: needs-guidance**

I did not change any code. I found a hard block, not a normal task obstacle.

**The block**

Task T-10 asks for edits to `scripts/backlog/guards.ts` and `scripts/backlog/guards.test.ts`. But `scripts/backlog/close.ts:87` lists `scripts/backlog/` in `FORBIDDEN_PATHS`. The close step checks the scope of every headless attempt against this list. So the close will reject any edit to these files, no matter how correct the fix is.

The task description says this directly: "NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS. Sesion interactiva, TDD, code-review." This means the task itself states it needs a human, interactive session — not a headless dispatch.

**Why I stopped**

I run as a headless worker under `BACKLOG_DISPATCH_ACTIVE=1`. The task's own text says this exact work must NOT run headless. This is a contradiction between how the task was queued and what the task says about itself. I have no channel to ask a person mid-task, so per the headless-invariant rule, I stop here and report the conflict instead of guessing.

**What I did on the board**

I added a note to T-10 with this finding, for the person who reviews the blocked task. I did not tick any acceptance criterion, since none can be satisfied without an edit the close will always reject.

**My hypothesis for the reviewer**

Someone should re-queue this task for an interactive session, per its own instructions, or add a one-time exception to the close's scope check for this specific task and file set.
Rama: task/T-10
Log: .backlog/.dispatch/T-10/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
