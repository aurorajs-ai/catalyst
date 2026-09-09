---
id: T-41
title: Realign catalyst-form-composer-auditor with the SPEC-14 span model
status: In Progress
assignee: []
created_date: '2026-09-09 22:33'
updated_date: '2026-09-09 22:59'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-6
dependencies: []
references:
  - T-39
priority: high
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`catalyst-form-composer-auditor` documents a form-layout model the generator no longer implements. Its "Grid tiers" and "Col-span proportions (AUTHORITATIVE)" tables, and its `references/catalyst-detail-form-rules.md` (`SPAN_TABLE`, `calculateFieldColSpan`, `gridMode`), describe compact/medium/full tiers over grid-2/grid-6/grid-12.

Measured while working T-39: `calculateFieldColSpan`, `gridMode` and `SPAN_TABLE` appear NOWHERE in `packages/cli/src` — only in those two markdown files and in their packager mirror. What the generator actually implements is SPEC-14: one uniform 12-column grid, `widget.span`, `resolveFieldSpan` and `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`), with grouping and tabs driven by `widget.group` / `widget.tab` in `partials/form/form-body.eta`.

The drift is not cosmetic: Judge 1's checklist item 2 ("col-span matches calculateFieldColSpan(type, length, gridMode)") would flag every span T-39 declared as a violation. A stale skill that fails correct code is worse than no skill.

Realign the compact ruleset and the reference file with SPEC-14, including `widget.span`, the per-container `applyAutoExpand` pass, and the group/tab rendering hierarchy the template really emits. Rewrite the three judge prompts so their checklists cite the real helpers.

The skill exists twice: the source under `frontend/.claude/skills/` and a packager mirror under `packages/cli/src/templates/frontend/application/.claude/skills/`. Edit the source, then regenerate the mirror with the packager — never hand-edit the mirror.

Test command: pnpm cli:test

Files to touch:
- frontend/.claude/skills/catalyst-form-composer-auditor/
- packages/cli/src/templates/frontend/application/.claude/skills/catalyst-form-composer-auditor/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No skill file mentions calculateFieldColSpan, gridMode, SPAN_TABLE or the compact/medium/full tiers
- [ ] #2 The compact ruleset documents widget.span, resolveFieldSpan and the per-container applyAutoExpand pass
- [ ] #3 Judge 1's checklist cites the helpers the generator really implements
- [ ] #4 The packager mirror under packages/cli matches the source skill
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
