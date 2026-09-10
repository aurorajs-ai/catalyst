---
id: T-48
title: Grant both dispatch lanes the CLI build and the local generator
status: In Progress
assignee: []
created_date: '2026-09-10 08:18'
updated_date: '2026-09-10 09:25'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/130'
  - T-44
  - T-46
  - T-36
priority: high
type: chore
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A dispatched worker cannot run `catalyst generate`. T-46 — a task whose whole content is "lay out a form" — reached the schema edit and stopped there.

The commit `bf7faed9c` tried to fix it by adding `Bash(node packages/cli/bin/run.js:*)` and `Bash(pnpm cli:build:*)` to `.claude/settings.json`. That does the opposite of its intent. The dispatcher reads `.claude/settings.json` as the surface to TAKE AWAY, never as one to grant: `settingsAllowRulesToDeny` subtracts from it every rule the lane does not itself allow, and emits the remainder as `--disallowedTools`.

Measured 2026-09-10 against `origin/main` at `a418f3638`:

```
frontier: Bash(pnpm cli:build:*)                laneGrants=false  denied=true
frontier: Bash(node packages/cli/bin/run.js:*)  laneGrants=false  denied=true
local:    identical
```

So the two rules are now denied by an EXPLICIT rule instead of by omission. A worker still cannot build or run the generator.

The grant belongs in the lane files. PR #130 carried the right content for the frontier lane and was closed without merging; its branch is gone. Three rules, not two — it also added `Bash(pnpm --dir packages/cli install:*)`, which `packages/cli` needs because it is deliberately not a workspace member (root CLAUDE.md, D8).

Known trade-off, already decided in `bf7faed9c`: `pnpm cli:build` resolves through `packages/cli/package.json`, and `packages/cli/` is a HUMAN_REVIEW soft path — a worker may edit it. The reach is not new (`pnpm cli:test` already resolves through the same file). Closing that properly is T-36.

This task is NOT dispatchable: it edits `.claude/settings.json` (hard list, guard 1c) and a `.claude/` path (guard 1d, T-44). It runs in an interactive session by design.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/frontier.settings.json
- scripts/backlog/lanes/local.settings.json
- .claude/settings.json
- scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 frontier.settings.json grants Bash(pnpm cli:build:*), Bash(node packages/cli/bin/run.js:*) and Bash(pnpm --dir packages/cli install:*)
- [ ] #2 .claude/settings.json carries the same three rules, so the subtraction leaves them granted rather than denied
- [ ] #3 A measurement proves the three rules reach a worker on the frontier lane: laneGrants=true and denied=false
- [ ] #4 launch.test.ts asserts the new counts, and its covered-rule list grows to include the three
- [ ] #5 WRITABLE_TREE_RUNNERS carries a NARROW named exception for that one path, documented with its reason, and a test proves any other node rule is still refused
- [ ] #6 local.settings.json is unchanged, and the H8 test (no standing pnpm rule) still passes untouched
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-10 09:25
---
Alcance reducido a un solo carril. La implementacion escalo dos contradicciones verificadas: el prefijo 'node ' esta en WRITABLE_TREE_RUNNERS (launch.test.ts:709), y el carril local no lleva ninguna regla pnpm permanente (H8, launch.test.ts:563, README.md:305). Decision del humano: FRONTIER SI, con una excepcion estrecha y nombrada solo para packages/cli/bin/run.js, documentada, sin relajar la lista, y con un test que demuestra que cualquier otra regla node sigue rechazada. La sostienen tres hechos: el binario global catalyst apunta al checkout principal, asi que un slot correria el dist ajeno contra sus fuentes; Bash(pnpm cli:test:*) ya esta concedido y resuelve por el mismo packages/cli/package.json editable, luego el alcance no es nuevo; y la barrera real es el scope-check del cierre mas la marca de revision humana, no el fichero del carril. T-36 lo cierra bien. LOCAL NO: lane:local solo admite tier:minor y la tabla de triaje define Minor como 'NO catalyst CLI run', asi que la concesion no serviria a ningun caso y romperia H8. El test H8 queda intacto.
---
<!-- COMMENTS:END -->
