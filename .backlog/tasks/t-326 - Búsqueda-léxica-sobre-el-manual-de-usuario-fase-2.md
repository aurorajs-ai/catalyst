---
id: T-326
title: Búsqueda léxica sobre el manual de usuario (fase 2)
status: In Progress
assignee: []
created_date: '2026-10-28T21:50:00Z'
updated_date: '2026-10-29T11:33:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-325
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: low
type: feature
ordinal: 198001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El usuario necesita encontrar la sección que responde a su pregunta escribiéndola en su idioma. Esta fase añade una búsqueda léxica en el backend detrás de un puerto, con lematizador del idioma, filtrada por permiso, y registra las búsquedas fallidas para decidir con evidencia si hace falta búsqueda semántica.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (grupo 7 de tasks.md).

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/

Files to touch:
- backend/src/@aurora/modules/manual/
- backend/src/@config/manual/
- backend/test/acceptance/manual/
- frontend/src/@aurora/modules/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una palabra flexionada encuentra su sección en el idioma del manual
- [ ] #2 La búsqueda no devuelve secciones de pantallas sin permiso; sin token responde 401
- [ ] #3 El motor está detrás de un puerto y el handler no importa tipos del motor
- [ ] #4 Las búsquedas sin resultado o sin clic se registran sin identificar al usuario
- [ ] #5 El panel de ayuda tiene la caja de búsqueda
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
