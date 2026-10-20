---
id: T-261
title: Publicar en npm una versión nueva del CLI de catalyst
status: In Progress
assignee: []
created_date: '2026-10-12 09:30'
updated_date: '2026-10-20 18:08'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies:
  - T-260
  - T-160
priority: medium
type: chore
ordinal: 131001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proyecto independiente instala el CLI desde npm, y la versión publicada no lleva el andamiaje que compila ni los paquetes nuevos.
Evidencia: npm view @aurorajs.dev/catalyst-cli da 2.0.0, publicada el 2026-09-20, antes de T-234, T-176 y T-225 (medido 2026-10-12). Esa versión crea un backend que no compila.
Hecho cuando: la versión publicada crea con catalyst new una aplicación que instala identity y production-planning y se despliega con la pieza de T-160.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 npm publica una versión mayor que 2.0.0 con scripts/release-cli.ts
- [ ] #2 El CLI instalado desde npm, no el local, crea con catalyst new + add identity + add production-planning una aplicación que compila y arranca
- [ ] #3 La versión publicada incluye los artefactos de despliegue de T-160 si T-160 los puso en la plantilla
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
