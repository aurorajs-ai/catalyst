---
id: T-236
title: Pulido visual de fiscal
status: In Progress
assignee: []
created_date: '2026-10-02 11:38'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:fiscal'
dependencies: []
priority: low
type: chore
ordinal: 107001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas del BC fiscal tienen detalles visuales que conviene retocar.
Evidencia: sesión interactiva de /polish con el overlay de anotación.
Hecho cuando: cada retoque aceptado por el desarrollador está commiteado y anotado en las notas.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/fiscal/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/fiscal/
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
