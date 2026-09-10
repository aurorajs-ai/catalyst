---
id: T-44
title: >-
  Block skill-editing tasks from dispatch and correct the README's
  editable-skills claim
status: Done
assignee: []
created_date: '2026-09-10 06:54'
updated_date: '2026-09-10 08:12'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-41
priority: high
type: bug
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A dispatched worker cannot edit any path containing a .claude/ segment, so every task that edits a skill dies as needs-guidance. T-41 was the first to hit it.

Measured 2026-09-10 with claude -p probes on a temporary repo. Under --permission-mode dontAsk — the mode scripts/backlog/launch.ts starts every dispatched worker in — an Edit on a path with a .claude/ segment is denied with decision_reason_type mode under EVERY rule shape tried: Edit(./**), Edit(**), Edit(**/.claude/**), Edit(**/.claude/skills/**), the exact relative path, and the exact absolute path. Controls that PASS with Edit(./**): sub/plain/a.md and sub/.hidden/a.md — so it is the name .claude, not hidden directories. Without dontAsk the same rule on the same path allows the edit, which is why an interactive session never sees this.

Real-world evidence: .backlog/.dispatch/T-41/intento-1/stream.jsonl holds three Edit/Write denials on frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md and one successful Edit on frontend/src/main.ts, in the same run with the same allow list.

Two consequences:

1. scripts/backlog/README.md:651 states that a skill under .claude/skills/ stays editable, and calls it the allowance the wider lane exists for. That claim is false and was never measured. Correct it and record the measurement beside it.
2. No lane settings change can fix this, so the dispatch guard must refuse a task whose Files to touch list reaches a .claude/ path BEFORE a slot is taken, with a reason naming the real cause — otherwise the next reader spends a whole attempt rediscovering it.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/README.md
- scripts/backlog/guards.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 scripts/backlog/README.md no longer claims a dispatched worker can edit a skill under .claude/skills/, and records the measurement that disproves it
- [x] #2 A dispatch guard refuses a task whose Files to touch names a path with a .claude/ segment, before a slot is taken
- [x] #3 The refusal reason names the real cause (dontAsk denies every .claude/ edit) and points to running the task in an interactive session
- [x] #4 A guard test covers both the refusal and a task with no .claude/ path passing
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
**Cerrada.** PR #129 fusionada el 2026-09-10 08:12 UTC, merge commit `a418f363837aec62b140e02a548822f6f6f84b7c`.

Dos fallos de CI en la primera subida, ninguno de T-44:

1. El espejo del packager no se regeneró antes del push. Corregido: `node scripts/packager/publish.mjs` va dentro del propio commit de T-44, como hace el resto del repo.
2. `launch.test.ts` esperaba 30 reglas de proyecto denegadas y hay 32. El commit `bf7faed9c` de `main` añadió dos reglas a `.claude/settings.json` sin actualizar la aserción. Corregido en un commit propio dentro de la misma PR, con el aprendizaje anclado en el comentario del test.

Al medir ese segundo fallo apareció un defecto en `main` que queda ABIERTO: `bf7faed9c` no concede lo que su mensaje dice. El despachador lee `.claude/settings.json` como la superficie que hay que QUITAR, así que las dos reglas nuevas acaban en `--disallowedTools` en ambos carriles. Para concederlas de verdad van en `scripts/backlog/lanes/frontier.settings.json`. Pendiente de decisión del humano (qué carriles).
<!-- SECTION:FINAL_SUMMARY:END -->
