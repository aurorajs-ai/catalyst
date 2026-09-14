---
id: T-61
title: Declare the local lane's real context window so Claude Code compacts in time
status: Done
assignee: []
created_date: '2026-09-11 09:43'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-60
priority: medium
type: bug
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude Code does not recognise `qwen/qwen3.8-27b`, so it assumes a 200k context window and auto-compacts against that number. The context LM Studio actually has loaded is 80896 tokens. The assumption is 2.5x the real window, which is the dangerous direction: the conversation is allowed to grow past what the server can accept, and the failure lands mid-attempt, after the worker has already read files.

## Measured on 2026-09-11

- `lms ps` reports `CONTEXT 80896` for the loaded `qwen/qwen3.8-27b`.
- The CLI itself names the lever: "auto-compact keeps this session within 200k tokens (the context window it assumes) ... or set CLAUDE_CODE_MAX_CONTEXT_TOKENS to its real window".
- Captured on the wire through a proxy, a local-lane request carries `max_tokens: 32000`. Input plus that reservation must fit in 80896, so the usable input is well below the loaded window. The declared value must account for the reservation instead of restating 80896.
- `CLAUDE_CODE_MAX_CONTEXT_TOKENS` is declared nowhere under `scripts/` or `.claude/`.

## Why the lane env block is the right home

`spawnWorker` strips the parent process's inherited `CLAUDE_CODE_*` keys, and keeps the lane's OWN overlay (see `launch.test.ts`, "keeps the lane's OWN ANTHROPIC_* overlay, which is how the local lane reaches LM Studio"). A key declared in `local.settings.json`'s `env` block therefore reaches the worker, while an inherited one never would.

## Scope

One key in an existing `env` block, plus the test that guards it. Do NOT edit `packages/cli/src/templates/monorepo/scripts/backlog/...` — the close regenerates that mirror itself.

The frontier lane is unaffected: it talks to the real API, whose window Claude Code already knows.

Lane note: this task is `lane:frontier` because `scripts/backlog/` is refused on `lane:local`, not because of its size.

Allowed new artifacts: none.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/local.settings.json
- scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The local lane's env block in scripts/backlog/lanes/local.settings.json declares CLAUDE_CODE_MAX_CONTEXT_TOKENS
- [x] #2 The declared value leaves room for the max_tokens the CLI reserves (32000 measured) inside the 80896-token loaded context, and the notes record how the number was derived
- [x] #3 launch.test.ts asserts the local lane's composed launch env carries CLAUDE_CODE_MAX_CONTEXT_TOKENS, so a later edit that drops the key fails the suite
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Añadir CLAUDE_CODE_MAX_CONTEXT_TOKENS=48896 (80896 medido con lms ps, menos 32000 de max_tokens medido en la petición) al bloque env de local.settings.json; añadir en launch.test.ts un test que lea el fichero real y compruebe que buildLaunch lo propaga a launch.env; correr pnpm test:backlog.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: scripts/backlog/lanes/local.settings.json declara "CLAUDE_CODE_MAX_CONTEXT_TOKENS": "48896" en su bloque env. AC2: derivación — lms ps midió 80896 tokens de contexto cargado; una petición capturada por proxy en el carril local llevaba max_tokens: 32000; 80896 - 32000 = 48896, el valor declarado, que deja sitio a la reserva de max_tokens dentro de la ventana real en lugar de repetir 80896. AC3: launch.test.ts añade el test 'carries CLAUDE_CODE_MAX_CONTEXT_TOKENS from the shipped local.settings.json into the composed launch env' (describe buildLaunch): lee el fichero real y comprueba launch.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS === '48896' tras llamar a buildLaunch. Verificación: pnpm test:backlog -> 1313 pass, 0 fail. Solo se tocaron los dos ficheros declarados (git status --porcelain).

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-61/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-11 09:49
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/150
---

created: 2026-09-11 10:43
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
