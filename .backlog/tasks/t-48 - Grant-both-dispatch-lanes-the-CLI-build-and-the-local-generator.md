---
id: T-48
title: Grant both dispatch lanes the CLI build and the local generator
status: In Progress
assignee: []
created_date: '2026-09-10 08:18'
updated_date: '2026-09-10 08:19'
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
- [ ] #1 Both lane files grant Bash(pnpm cli:build:*), Bash(node packages/cli/bin/run.js:*) and Bash(pnpm --dir packages/cli install:*)
- [ ] #2 .claude/settings.json carries the same three rules, so the subtraction leaves them granted rather than denied
- [ ] #3 A measurement proves the three rules reach a worker on BOTH lanes: laneGrants=true and denied=false
- [ ] #4 launch.test.ts asserts the new counts, and its 12-rule covered list grows to include the three
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
