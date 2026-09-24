---
id: T-189
title: Pulido visual de common
status: In Progress
assignee: []
created_date: '2026-09-24 16:29'
updated_date: '2026-09-24 16:34'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:common'
dependencies: []
priority: low
type: chore
ordinal: 64001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas del BC common tienen detalles visuales que el desarrollador quiere retocar.
Evidencia: sesión interactiva de /polish, guiada en el navegador con el overlay de anotación.
Hecho cuando: cada retoque aceptado queda en su propio commit y anotado en las notas.

Files to touch:
- frontend/src/app/domains/admin/apps/common/
- backend/src/@app/common/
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
- e04aefecd — submenú de Common en español: «Idiomas», «Países», «Áreas administrativas 1/2/3». Toca frontend/public/i18n/navigation/es.json, fuera de Files to touch; mismo asunto y aprobado en sesión. El breadcrumb usa las mismas claves.
<!-- SECTION:NOTES:END -->
