---
id: T-262
title: Empaquetar reporting para instalarlo con catalyst add
status: In Progress
assignee: []
created_date: '2026-10-12 21:11'
updated_date: '2026-10-13 11:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies:
  - T-260
priority: medium
type: feature
ordinal: 132001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los paquetes que aportan cubos (production-planning, iam) los registran con ReportEngineModule.forFeature, pero en una aplicación independiente nada los ejecuta ni los muestra. El registro único (forRoot), el cargador de informes de sistema y las pantallas viven en el BC reporting, que catalyst add no distribuye.
Evidencia: ReportEngineModule.forRoot() en backend/src/@api/reporting/reporting.module.ts:60; no existe scripts/packager/backend/reporting.mjs (medido 2026-10-12, durante T-260).
Hecho cuando: catalyst new + add identity + add production-planning + add reporting muestra y ejecuta el informe de rendimiento de producción.

Test command: pnpm test:packager

Files to touch:
- scripts/packager/backend/
- scripts/packager/frontend/
- packages/cli/src/generator/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 reporting es un paquete de catalyst add con backend y frontend
- [ ] #2 Sobre catalyst new + add identity, add reporting compila con nest build y ng build sin ediciones a mano
- [ ] #3 Con production-planning instalado, el informe de rendimiento de producción aparece y se ejecuta
- [ ] #4 El job scaffold-build-check compila también el montaje con reporting
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
