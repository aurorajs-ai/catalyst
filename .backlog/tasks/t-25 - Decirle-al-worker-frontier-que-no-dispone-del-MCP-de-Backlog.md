---
id: T-25
title: Decirle al worker frontier que no dispone del MCP de Backlog
status: Done
assignee: []
created_date: '2026-09-09 12:24'
updated_date: '2026-09-09 14:43'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
priority: low
type: chore
ordinal: 2500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado por el revisor de T-24. El bloque generado de `CLAUDE.md` (lineas ~326-354) le dice a TODO agente que lea el fichero: "This project uses Backlog.md MCP for all task and project management activities... You MUST read the overview resource", y nombra `backlog://workflow/overview` y `backlog.get_backlog_instructions()`.

El worker frontier lee `CLAUDE.md` — su propio anexo lo dice: "The project CLAUDE.md and every skill it points at still apply". Pero desde T-24 no carga ningun servidor MCP, asi que esos dos manejadores no existen para el.

No lo introdujo T-24: antes tampoco podia usarlos, estaban denegados por omision bajo `--permission-mode dontAsk` (README.md:317 y :374). T-24 solo convierte "cargado y rechazado" en "ausente". El coste real es que el worker gasta turnos intentando algo imposible, o escala una duda que no lo es.

El carril local ya lo resuelve: `worker-system-prompt.md:6` le dice explicitamente "no MCP server loads for you". El anexo del carril frontier no dice nada equivalente.

Opcion mas probable: anadir a `frontier-worker-addendum.md` una linea que anule el bloque de Backlog MCP del CLAUDE.md, igual que ya anula la lectura del tablero indicando que `worker-edit.ts --view` es su unica lectura. Sin tocar el bloque generado de CLAUDE.md, que sirve a las sesiones interactivas donde el MCP si carga.

Test command: pnpm test:backlog

Files to touch:
- .claude/skills/catalyst-backlog/frontier-worker-addendum.md
- packages/cli/src/templates/monorepo/** (espejo: regenerar con node scripts/packager/monorepo.mjs, NUNCA a mano)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El anexo del carril frontier anula explicitamente el bloque de Backlog MCP del CLAUDE.md
- [x] #2 El bloque generado de CLAUDE.md queda intacto: sigue siendo cierto para sesiones interactivas
- [x] #3 El espejo del CLI esta regenerado con el packager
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
Ejecutada en sesion interactiva sobre el checkout principal, no despachada: la tarea declara `packages/cli/src/templates/monorepo/**` y `packages/cli/` es la primera entrada de FORBIDDEN_PATHS (`scripts/backlog/close.ts:77`), aplicable a los DOS carriles. `checkScope` (`close.ts:196`) mide el diff real, asi que un worker despachado habria cerrado con `scope-check-failed` al regenerar el espejo.

AC #1 — `.claude/skills/catalyst-backlog/frontier-worker-addendum.md:64-74`, nueva seccion "No MCP server loads for you", colocada antes de "Reporting on the board" para que "the wrapper below" siga resolviendo. Nombra los dos manejadores del bloque de CLAUDE.md (`backlog://workflow/overview` y `backlog.get_backlog_instructions()`), explica que el mecanismo es `--strict-mcp-config` (`scripts/backlog/launch.ts:822`, carril frontier; `:737` en el local), y distingue ausencia de permiso denegado para que el worker no lo escale como `needs-guidance`.

Guard anadido en la suite existente: `scripts/backlog/prompt.test.ts`, `it('cancels the CLAUDE.md Backlog MCP block, naming both handlers it must not attempt')`, dentro del describe 'the shipped frontier addendum template' que ya cubre los demas invariantes del anexo. Verificado NO tautologico: al borrar la seccion del anexo el fichero cierra 1 fail / 73 pass; con la seccion, 0 fail.

AC #2 — CLAUDE.md intacto. El diff son 4 ficheros y ninguno es un CLAUDE.md (`git diff --stat`). El bloque generado sigue siendo cierto para la sesion interactiva, donde el servidor MCP si carga; el anexo solo lo anula para el carril frontier, igual que `worker-system-prompt.md:6` ya lo hacia para el local.

AC #3 — espejo regenerado con `node scripts/packager/monorepo.mjs` (entrada con guard de invocacion directa; publica solo la plantilla de monorepo, que es la unica que contiene `.claude/**` y `scripts/**`, y evita los 2m15s de `publish.mjs` completo). Verificado con el mismo comando que usa la puerta del CI: `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo` devuelve exactamente los dos contrapuntos de mis ediciones y nada mas.

Puertas: `pnpm test:backlog` 1094/1094 pass, 0 fail. `pnpm test:packager` 219/219. `pnpm cli:test` 2605 passing, 0 failing, exit 0. Prettier no aplica: ninguno de los 4 ficheros cae bajo un prefijo de PRETTIER_WORKSPACES (`close.ts:793` = core-back, core-front, backend, frontend). Ningun barrel tocado.

Cierre: rama `chore/frontier-addendum-no-mcp`, commit `76f7f230b` (4 ficheros, 56 inserciones, ninguno es un CLAUDE.md), PR https://github.com/avvale/aurora-catalyst/pull/121 a `main`. Drift del espejo reverificado en limpio inmediatamente antes del push.
<!-- SECTION:NOTES:END -->
