---
id: T-57
title: 'Grant the root form of db:generate and db:check to the frontier lane'
status: Done
assignee: []
created_date: '2026-09-10 22:34'
updated_date: '2026-09-11 13:22'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-9
priority: medium
type: bug
ordinal: 84500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El skill catalyst-schema-migrations ensena la forma raiz en todos sus ejemplos (`pnpm db:check`, `pnpm db:generate --name ...`), pero scripts/backlog/lanes/frontier.settings.json solo concede la forma con --filter para esos dos comandos. Un worker headless que copie el ejemplo del skill tal cual ejecuta un comando DENEGADO, y en el carril frontera eso no produce un error recuperable: la lista del carril es toda la asignacion, asi que la ejecucion termina como needs-guidance sin haber hecho el trabajo.

T-9 cerro exactamente este hueco para db:query anadiendo el par glob de la forma raiz junto al par --filter. Los otros dos siguen con un solo par. Medido en main tras el merge de T-9 (PR #144): db:generate y db:check tienen dos reglas cada uno, db:query tiene cuatro. db:migrate NO esta concedido y no debe estarlo, porque escribe.

Alcance: anadir `Bash(pnpm db:generate)` / `Bash(pnpm db:generate *)` y `Bash(pnpm db:check)` / `Bash(pnpm db:check *)` al carril, y espejar las cuatro entradas nuevas en FRONTIER_ALLOW de scripts/backlog/launch.test.ts, en el mismo orden del fichero. El test asserta deepEqual contra la lista del JSON, asi que un desajuste de orden lo rompe. Ninguna regla puede combinar un `*` intermedio con un `:*` final (T-7: esa forma no casa con nada).

No concede alcance nuevo: el script raiz es un proxy que ejecuta el mismo db:generate / db:check del workspace, ambos offline.

Nota de despacho: scripts/backlog/ esta en la lista blanda, asi que la tarea se despacha con normalidad y su PR queda marcada harness-review para que una persona la lea. En lane:local estaria rechazada por el extra de `scripts/`, de ahi lane:frontier.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/frontier.settings.json
- scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 frontier.settings.json concede db:generate y db:check como PARES glob, en la forma raiz y en la forma --filter, y ninguna regla combina un * intermedio con un :* final
- [x] #2 FRONTIER_ALLOW en launch.test.ts espeja la lista allow del JSON entrada por entrada y en el orden del fichero, y pnpm test:backlog pasa
- [x] #3 db:migrate sigue sin concederse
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
2026-09-11 lote task/T-34: frontier.settings.json anade Bash(pnpm db:generate), Bash(pnpm db:generate *), Bash(pnpm db:check), Bash(pnpm db:check *); launch.test.ts FRONTIER_ALLOW espeja el JSON (164/164); db:migrate ausente de toda lista; README bloque 'As shipped' actualizado.

PR: https://github.com/avvale/aurora-catalyst/pull/154 (lote, rama task/T-34)
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
frontier.settings.json grants the root forms pnpm db:generate / pnpm db:check (bare and with arguments) beside the --filter forms; db:migrate stays ungranted; launch.test.ts mirrors the JSON. PR #154.
<!-- SECTION:FINAL_SUMMARY:END -->
