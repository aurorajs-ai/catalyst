---
id: T-121
title: >-
  Resolver el checkout principal en resolveContext para que un comando backlog
  lanzado desde un worktree no escriba la copia aislada
status: Done
assignee: []
created_date: '2026-09-18 00:05'
updated_date: '2026-09-18 08:12'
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
- [x] #1 Un comando del despachador ejecutado desde un worktree resuelve el .backlog/ del checkout principal, no la copia del worktree, fijado por un test que simula ambos directorios
- [x] #2 Una pasada del reconciliador disparada desde un worktree ve .backlog/.dispatch/ del checkout principal, de modo que los locks, los slots y el marcador close-attempt-enqueued dejan de ser invisibles
- [x] #3 El JSDoc de resolveContext deja de afirmar que todo disparador corre en el checkout principal, y explica por que el Worktree Gate lo hacia falso
- [x] #4 Un repositorio sin worktrees se comporta exactamente igual que hoy, con un test que lo fija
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
Alcance acotado tras medir la cadena: el sintoma 2 (el binario backlog ejecutado a mano desde un worktree) NO pasa por resolveContext. El CLI de Backlog.md es externo y resuelve su propio proyecto; honra BACKLOG_CWD, medido con un directorio vacio. Queda fuera de esta tarea y se abre aparte. El AC 1 se reescribio para hablar del despachador.

Arreglo: entry.ts pasa a ser el unico resolvedor del checkout principal (resolveMainCheckout mas resolveContext) sobre git rev-parse --git-common-dir. graph-cli.ts ya lo tenia resuelto asi; sus dos funciones se consolidan en entry.ts y dispatch.ts, watch.ts y graph-cli.ts las comparten. El repoRoot de dispatch.ts, que resuelve lanes.json, los ficheros de settings y los slots, resuelve igual y sigue sin admitir BACKLOG_CWD a proposito.

Evidencia AC 1 y AC 2: prueba de punta a punta con git real desde este worktree. findRepoRoot devolvia la ruta del worktree; resolveContext devuelve /Users/carlos/Projects/aurora/aurora-catalyst. Ademas pnpm backlog:watch arranca desde el worktree y lee el tablero del checkout principal. Tests: entry.test.ts fija el caso worktree (git-common-dir absoluto) y el caso sin worktrees (git-common-dir relativo).

Evidencia AC 3: entry.ts, JSDoc de resolveContext. Desaparece la afirmacion de que todo disparador corre en el checkout principal; el texto nuevo nombra el Worktree Gate, el modo de fallo de findRepoRoot y el incidente medido de T-4.

Evidencia AC 4: test de entry.test.ts con git-common-dir relativo, que fija la ruta del repositorio sin worktrees. Medido aparte: desde un subdirectorio git imprime ../.git y path.resolve lo corrige, asi que el caso tampoco cambia.

Puertas: pnpm test:backlog 1558 pass 0 fail. pnpm test:packager 230 pass 0 fail tras regenerar el espejo. hr:lint-barrels sin hallazgos en scripts/backlog; los que fallan son de backend y frontend y ya fallaban en main. Prettier no aplica: scripts/ queda fuera de PRETTIER_WORKSPACES. Revision: un juez ciego mas code-review medium, sin fallos de correccion; se arreglaron un test tautologico y la deriva del README.

PR 259 abierta contra main.

## Registro de ejecución

- **Modo:** supervisada — `scripts/backlog/` está en `SUPERVISED_ONLY_PATHS`, así que ningún carril puede despacharla
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #259
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-18 08:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
