---
id: T-347
title: Tours y capítulos generales del manual para listados y formularios
status: In Progress
assignee: []
created_date: '2026-10-31T15:08:00Z'
updated_date: '2026-10-31T15:22:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
priority: medium
type: feature
ordinal: 217001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada capítulo y cada tour del manual repite cómo se usa un listado y un formulario (buscar, filtrar, columnas, exportar, crear, editar, eliminar). Con un manual por módulo, el usuario ve lo mismo en cada pantalla.

Evidencia: cliter/tools/manual/es/tours/key-value.yaml — sus cinco pasos son genéricos; key-value.md dedica cuatro de seis secciones a acciones comunes.

Hecho cuando: lo común se explica una vez (capítulo, tours y vídeo generales en docs/manual del scaffold) y cada pantalla documenta solo lo suyo.

Test command: pnpm test:manual

Files to touch:
- openspec/changes/add-general-manual-tours/
- scripts/manual/
- frontend/src/@aurora/modules/manual/
- docs/manual/
- cliter/tools/manual/
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/manual/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un tour general de listados sale una vez, en el primer listado que abre el usuario, y localiza los elementos por su papel
- [ ] #2 Un tour general de formularios sale una vez, en el primer formulario que abre el usuario
- [ ] #3 El panel de ayuda ofrece un desplegable con los tours disponibles en la pantalla (general y propio)
- [ ] #4 El compilador acepta tours y vídeos en los capítulos generales de docs/manual
- [ ] #5 Existe el capítulo general de listados y formularios con su vídeo, y Key Values queda sin contenido genérico
- [ ] #6 El skill catalyst-user-manual y /manual:write mandan lo genérico al capítulo general
- [ ] #7 Las plantillas del CLI reflejan el mecanismo y el contenido general del scaffold
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
