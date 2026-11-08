---
id: T-376
title: Las tres skills de catálogo «-guard» llevan el prefijo catalyst-
status: In Progress
assignee: []
created_date: '2026-11-08T17:42:00Z'
updated_date: '2026-11-08T18:31:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: low
type: chore
ordinal: 248001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las skills processes-guard, business-rules-guard y harness-rules-guard vienen de catalyst, pero su nombre no lo dice; el resto de skills propias usan el prefijo catalyst-.

Evidencia: decidido en la sesión de exploración de T-371 (2026-11-08). 21 ficheros nombran processes-guard (skill, comandos /processes:*, openspec/config.yaml, docs/processes/, una rule y sus copias en packages/cli/src/templates/monorepo/); business-rules-guard y harness-rules-guard siguen el mismo patrón.

Hecho cuando: las tres skills se llaman catalyst-processes-guard, catalyst-business-rules-guard y catalyst-harness-rules-guard, ninguna referencia viva usa el nombre antiguo (los changes archivados no se tocan) y REGISTRY.md está regenerado.

Test command: rg -uu --glob '!**/archive/**' --glob '!**/node_modules/**' -e 'processes-guard|business-rules-guard|harness-rules-guard' | rg -v 'catalyst-(processes|business-rules|harness-rules)-guard'

Files to touch:
- .claude/skills/processes-guard/
- .claude/skills/business-rules-guard/
- .claude/skills/harness-rules-guard/
- .claude/skills/REGISTRY.md
- .claude/commands/
- .claude/rules/
- CLAUDE.md
- openspec/config.yaml
- docs/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las tres skills se llaman con el prefijo catalyst- en el repo y en las plantillas de la CLI
- [ ] #2 Ninguna referencia fuera de changes archivados usa los nombres antiguos
- [ ] #3 REGISTRY.md regenerado con catalyst-update-skill-registry
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
