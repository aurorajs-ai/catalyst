---
id: T-339
title: Acción de ayuda global que abre el panel del manual desde cualquier pantalla
status: In Progress
assignee: []
created_date: '2026-10-29T13:03:00Z'
updated_date: '2026-10-29T16:29:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: medium
type: feature
ordinal: 198501
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hoy el panel de ayuda solo se abre desde el botón de una pantalla que ya tiene capítulo, así que buscar en el manual exige saber de antemano qué pantalla tiene la respuesta. Esta tarea añade una acción de ayuda global en la cabecera del sitio que abre el panel sin capítulo, con la búsqueda de la fase 2 enfocada. No depende del asistente ni de los recorridos; el asistente (T-338) usará este mismo modo del panel.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (tarea 8.4 de tasks.md; requisito «A global help action opens the panel from any screen»).

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/manual/**/*.spec.ts --include=src/app/domains/admin/layout/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/modules/manual/
- frontend/src/app/domains/admin/layout/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El panel de ayuda se abre sin capítulo, con la caja de búsqueda enfocada
- [ ] #2 La cabecera del sitio muestra la acción de ayuda global en cualquier pantalla y no la muestra si el índice del manual está vacío
- [ ] #3 El botón de ayuda de cada pantalla sigue abriendo su capítulo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
