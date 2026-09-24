---
id: T-192
title: Pulido visual de app
status: In Progress
assignee: []
created_date: '2026-09-24 18:54'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
dependencies: []
priority: low
type: chore
ordinal: 67001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas de la aplicación tienen detalles visuales que el desarrollador quiere retocar.
Evidencia: sesión interactiva de /polish, guiada en el navegador con el overlay de anotación.
Hecho cuando: cada retoque aceptado queda en su propio commit y anotado en las notas.

Files to touch:
- frontend/src/app/
- backend/src/@app/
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
