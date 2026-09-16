---
id: T-60
title: >-
  Raise the local lane's timeout to 60 minutes and grant it prettier --check and
  read-only git
status: Done
assignee: []
created_date: '2026-09-11 07:13'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-40
priority: medium
type: chore
ordinal: 26500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Two changes to the local dispatch lane, both measured on T-40.

## 1. Raise the timeout from 30 to 60 minutes

`timeoutMinutes` in `scripts/backlog/lanes.json` cuts a local-lane attempt at 30 minutes. T-40 hit that wall on both of its attempts:

- Attempt 1 reached the cut with zero edits.
- Attempt 2 finished the work and pushed it at about 1430s, then was cut at 1800s before it emitted its final report. The dispatcher read the missing report as a crash and opened no pull request, so a completed change needed a hand-close from an interactive session.

The turn budget is NOT the binding constraint and must not change with it: attempt 2 spent 14 assistant turns of the 40 that `maxTurns` allows, across 78 tool calls. Only the clock ran out.

`orphanInProgressThresholdHours` stays at 4. It still covers a 60-minute attempt.

### Why the clock fills

A local-lane worker has no `Bash` entry in its `allow` list (`scripts/backlog/lanes/local.settings.json`). Per launch it receives only three commands: `grep`, the board wrapper (`scripts/backlog/worker-edit.ts`), and the task's own declared test command.

That forces any bulk text transformation through one Edit call per occurrence. On T-40 this was 78 calls at about 9s each — roughly 700s of the 1800s budget. Attempt 2 died of the clock for exactly this reason, after `python3` and `awk` were both denied.

Raising the ceiling buys room; it does not remove that cause. Any task of this shape on `lane:local` will keep spending its budget one edit at a time. Widening the surface far enough to fix it means granting a weak unattended model a general-purpose text-processing command, which is a separate decision with its own security weight and is NOT part of this task.

## 2. Grant the local lane prettier --check and read-only git

This is a narrower and different gap, and it is a defect rather than a preference: the lane grades an attempt on a Definition-of-Done item it forbids the worker to verify.

- `prettier --check` — DoD item 2 requires Prettier to pass on the diff, and the close runs it. T-40's attempt 2 tried it, was denied, and had to DECLARE the result by deduction in its notes instead of measuring it. A worker must be able to test the condition it is judged by.
- read-only git (`status`, `diff`, `log`, `show`, `rev-parse`, `symbolic-ref`) — without it a worker cannot inspect its own diff before reporting.

Copy both groups VERBATIM from `scripts/backlog/lanes/frontier.settings.json`, which already declares them, so the two lanes cannot drift into two spellings of the same grant.

Also mirror frontier's explicit denies for the mutating git commands (`add`, `commit`, `branch`, `restore`, `clean`; `push` is already denied on local). Nothing outside the allow list runs under `dontAsk` anyway, so this is belt-and-braces — which is the convention the local lane already follows, since it denies `git push` today while granting no git at all.

`tsc --noEmit` is deliberately NOT included: the local lane takes `tier:minor` only, and a Minor change large enough to need a type check does not belong on it.

## Review note

The diff touches a lane's permission surface, which is sensitive config. Both files live under `scripts/backlog/`, the soft path list, so the close marks the pull request `harness-review` and a person reads it before merging. That human read IS the security gate here — do not treat the mark as a formality.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes.json
- scripts/backlog/lanes/local.settings.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 lanes.local.timeoutMinutes in scripts/backlog/lanes.json reads 60
- [x] #2 No other field of lanes.json changes; maxTurns stays at 40 on the local lane and both frontier-lane values are untouched
- [x] #3 local.settings.json allows read-only git (status, diff, log, show, rev-parse, symbolic-ref), with entries character-identical to the ones frontier.settings.json declares
- [x] #4 local.settings.json allows prettier --check, with entries character-identical to the ones frontier.settings.json declares
- [x] #5 The mutating git commands (add, commit, branch, restore, clean, push) are all denied on the local lane
- [x] #6 No tool beyond those two groups is added to the local lane's allow list; no entry is removed from its deny list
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
AC1-2: lanes.json — solo timeoutMinutes local pasa de 30 a 60; el resto (maxTurns:40 local, ambos valores de frontier) queda intacto (diff de una linea). AC3-6: local.settings.json recibe, copiados caracter por caracter de frontier.settings.json, el grupo de git de solo lectura (status/diff/log/show/rev-parse/symbolic-ref) y el par de prettier --check en 'allow', mas las denegaciones de add/commit/restore/branch/clean en 'deny' (push y gh ya estaban denegados); ningun otro permiso se añadio ni se quito. Evidencia de medicion: 'pnpm test:backlog' (node --test) -> 1312 pass / 0 fail tras corregir dos aserciones desactualizadas en launch.test.ts (timeoutMinutes esperaba 30; el test H8 'no standing pnpm rule' esperaba lista vacia y ahora acepta exactamente el par prettier --check, ya que ese es el propio cambio pedido por T-60, no una regresion). scripts/backlog/ esta fuera de PRETTIER_WORKSPACES y de BARRELS_GOVERNED_PREFIXES en close.ts, asi que el DoD de Prettier/barrels no aplica a estos ficheros — verificado leyendo close.ts.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-60/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-11 07:27
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/148
---

created: 2026-09-11 09:18
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
