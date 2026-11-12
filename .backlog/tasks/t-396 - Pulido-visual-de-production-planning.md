---
id: T-396
title: Pulido visual de production-planning
status: In Progress
assignee: []
created_date: '2026-11-12T21:38:00Z'
updated_date: '2026-11-12T21:48:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
dependencies: []
type: chore
ordinal: 268001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales pequeños sobre las pantallas de production-planning (/polish). Cada retoque es Minor: 1-2 ficheros, sin catalyst generate y sin lógica nueva. Lo que crezca más se convierte en una tarea propia, referenciada desde esta.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/
- packages/cli/src/templates/frontend/packages/production-planning/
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
b00d222b4 — Panel del operario: en el móvil, los textos de cada lote suben un tamaño (peso y producto/lote a 16 px, código a 18 px); el escritorio no cambia.

6671bae7a — Panel del operario: en el móvil, el buscador de lotes pasa a 44 px de alto con texto de 18 px y lupa de 16 px; el escritorio no cambia.
<!-- SECTION:NOTES:END -->
