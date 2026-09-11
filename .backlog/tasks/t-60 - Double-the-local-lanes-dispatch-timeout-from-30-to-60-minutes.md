---
id: T-60
title: Double the local lane's dispatch timeout from 30 to 60 minutes
status: To Do
assignee: []
created_date: '2026-09-11 07:13'
updated_date: '2026-09-11 07:14'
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
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The local lane cuts an attempt at 30 minutes (`timeoutMinutes: 30` in `scripts/backlog/lanes.json`). Raise it to 60.

## What was measured

T-40 hit that wall on both of its attempts:

- Attempt 1 reached the cut with zero edits.
- Attempt 2 finished the work and pushed it at about 1430s, then was cut at 1800s before it emitted its final report. The dispatcher read the missing report as a crash and opened no pull request, so a completed change needed a hand-close from an interactive session.

The turn budget is NOT the binding constraint and must not change with it: attempt 2 spent 14 assistant turns of the 40 that `maxTurns` allows, across 78 tool calls. Only the clock ran out.

`orphanInProgressThresholdHours` stays at 4. It still covers a 60-minute attempt.

## Why the clock fills — the finding this task does NOT fix

A local-lane worker has no `Bash` entry in its `allow` list (`scripts/backlog/lanes/local.settings.json`). Per launch it receives only three commands: `grep`, the board wrapper (`scripts/backlog/worker-edit.ts`), and the task's own declared test command.

That forces any bulk text transformation through one Edit call per occurrence. On T-40 this was 78 calls at about 9s each — roughly 700s of the 1800s budget. Attempt 2 died of the clock for exactly this reason, after `python3` and `awk` were both denied.

While the surface stays as it is, any task of this shape on `lane:local` will repeat it. Raising the ceiling buys room; it does not remove the cause.

Copying the frontier lane's allow list would NOT close this specific gap: frontier grants read-only git, `prettier --check`, `tsc --noEmit` and the pnpm test scripts, but no general-purpose text-processing command either. The permission surface is a separate decision with its own security weight — a weak unattended model is deliberately given less reach — and it belongs in its own task, not in this one.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 lanes.local.timeoutMinutes in scripts/backlog/lanes.json reads 60
- [ ] #2 No other field of lanes.json changes; maxTurns stays at 40 on the local lane and both frontier-lane values are untouched
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
