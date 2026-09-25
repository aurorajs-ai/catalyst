---
id: T-202
title: Pulido visual de production-planning
status: In Progress
assignee: []
created_date: '2026-09-25 22:49'
updated_date: '2026-09-25 22:56'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
dependencies: []
type: chore
ordinal: 77001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales pequeños sobre las pantallas del BC production-planning, guiada en el navegador con el overlay de anotación (/polish). Cada retoque es Minor: 1–2 ficheros, sin catalyst generate y sin lógica nueva. Lo que sea mayor se convierte en una tarea nueva referenciada desde esta.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/**/*.spec.ts --watch=false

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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
c4f062c45 — production-dashboard: por debajo de md la lista de lotes y los eventos se apilan en vertical (lista a todo el ancho, alto máximo 45vh), la barra plegada pasa a horizontal y la cabecera gana gap-4.
<!-- SECTION:NOTES:END -->
