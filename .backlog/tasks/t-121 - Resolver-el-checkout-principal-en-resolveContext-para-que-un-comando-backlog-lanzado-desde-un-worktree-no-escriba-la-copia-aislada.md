---
id: T-121
title: >-
  Resolver el checkout principal en resolveContext para que un comando backlog
  lanzado desde un worktree no escriba la copia aislada
status: In Progress
assignee: []
created_date: '2026-09-18 00:05'
updated_date: '2026-09-18 07:09'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-4
  - T-117
priority: high
type: bug
ordinal: 110500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `resolveContext` (`scripts/backlog/entry.ts`) resuelve la raíz del repositorio con `findRepoRoot(cwd)`, y esa función devuelve el WORKTREE, porque un worktree también tiene un `package.json` llamado `aurora-catalyst`. Su JSDoc supone que todo disparador corre en el checkout principal, y el Worktree Gate del CLAUDE.md raíz hace falsa esa suposición: el trabajo vive en un worktree por mandato.

Una causa, dos síntomas medidos.

Síntoma 1, el 2026-09-16 con T-4: el hook `onStatusChange` lanzó `dispatch.ts` dentro del worktree. `.backlog/.dispatch/` está en `.gitignore`, así que esa pasada no vio locks, slots ni el marcador `close-attempt-enqueued`, y la regla 4 de `parent.ts` volvió a dar `Queued` a una tarea ya cerrada. El commit `c5a06eac7` se hizo en `task/T-105` y llegó a main con la PR 233.

Síntoma 2, el 2026-09-18 con T-117: `backlog task edit 117 -s "In Progress"` desde el worktree escribió la copia del worktree. El tablero del checkout principal siguió en `To Do` y el responsable lo vio parado. Lo mismo vale para `--append-notes` y `--check-ac`.

Arreglo apuntado: que `resolveContext` resuelva el checkout principal con `git rev-parse --git-common-dir`, que en un worktree devuelve el `.git` compartido del repositorio original.

Aviso: `scripts/backlog/` está en `SUPERVISED_ONLY_PATHS` (`scripts/backlog/guards.ts`), así que la guarda 1e bloquea esta tarea si alguien la encola. Es supervisada a propósito y se trabaja en una sesión interactiva.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/entry.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un comando `backlog` ejecutado desde un worktree escribe el `.backlog/` del checkout principal, no la copia del worktree, verificado con un test que simula ambos directorios
- [ ] #2 Una pasada del reconciliador disparada desde un worktree ve `.backlog/.dispatch/` del checkout principal, de modo que los locks, los slots y el marcador `close-attempt-enqueued` dejan de ser invisibles
- [ ] #3 El JSDoc de `resolveContext` deja de afirmar que todo disparador corre en el checkout principal, y explica por qué el Worktree Gate lo hacía falso
- [ ] #4 Un repositorio sin worktrees se comporta exactamente igual que hoy, con un test que lo fija
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
