---
id: T-38
title: >-
  El ejemplo de descomposicion headless documenta una ruta relativa a
  worker-edit.ts que el worker no puede ejecutar
status: Done
assignee: []
created_date: '2026-09-09 20:57'
updated_date: '2026-09-11 13:22'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-31
priority: low
type: bug
ordinal: 75500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El bloque de descomposicion headless de .claude/skills/catalyst-backlog/SKILL.md (alrededor de la linea 389) documenta la invocacion del wrapper con una ruta RELATIVA:

  npx --loglevel=error tsx scripts/backlog/worker-edit.ts T-10 --subtask ...

Pero workerEditCommand (scripts/backlog/worker-edit.ts:408-410) compone una ruta ABSOLUTA al MAIN checkout:

  npx --loglevel=error tsx <mainCheckoutPath>/scripts/backlog/worker-edit.ts <taskId>

y esa cadena exacta es el UNICO grant de Bash que el worker recibe para el wrapper. Un worker que copie la forma documentada resolveria scripts/backlog/worker-edit.ts relativo a su propio slot (una copia distinta del fichero, y una que ademas no lleva BACKLOG_CWD apuntando al tablero) y quedaria fuera de su grant, asi que el matcher de permisos lo deniega antes de ejecutarlo.

Preexistente y fuera del alcance de T-31 (split-dispatcher-forbidden-paths), registrado ahi durante la ronda 2 de review. Es documentacion: el arreglo es hacer que el ejemplo describa lo que el worker realmente puede ejecutar, no cambiar el wrapper.

Test command: pnpm test:backlog

Files to touch:
- .claude/skills/catalyst-backlog/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El ejemplo de --subtask en SKILL.md refleja la forma que el worker puede ejecutar de verdad, o dice explicitamente que la ruta la compone el dispatcher y no se escribe a mano
- [x] #2 Ninguna otra mencion del wrapper en SKILL.md deja entender que una ruta relativa funcione dentro de un slot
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
2026-09-11 lote task/T-34: SKILL.md usa <mainCheckoutPath>/scripts/backlog/worker-edit.ts con nota de que el dispatcher liga la ruta real por lanzamiento ({{WORKER_EDIT_COMMAND}}); grep sin restos de la forma relativa.

PR: https://github.com/avvale/aurora-catalyst/pull/154 (lote, rama task/T-34)
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The subtask example in catalyst-backlog/SKILL.md uses the absolute main-checkout path to worker-edit.ts that the dispatcher grants per launch. PR #154.
<!-- SECTION:FINAL_SUMMARY:END -->
