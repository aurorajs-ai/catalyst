---
id: T-413
title: Pulido visual de production-planning
status: In Progress
assignee: []
created_date: '2026-11-16T13:40:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
dependencies: []
type: chore
ordinal: 285001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales menores (Minor) sobre las pantallas del BC production-planning, guiada en el navegador con el overlay de anotación (/polish). Cada retoque aceptado se commitea por separado y se anota en las notas.

Test command: pnpm --filter aurora-front test --include src/app/domains/admin/apps/production-planning

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/
- backend/src/@app/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada retoque aceptado está anotado en las notas con su commit
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
