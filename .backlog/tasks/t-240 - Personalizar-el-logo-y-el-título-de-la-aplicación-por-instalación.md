---
id: T-240
title: Personalizar el logo y el título de la aplicación por instalación
status: In Progress
assignee: []
created_date: '2026-10-03 17:59'
updated_date: '2026-10-20 20:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:layout'
dependencies: []
priority: medium
type: feature
ordinal: 111001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación para un cliente no puede poner su logo ni su nombre. La cabecera de la barra lateral tiene fijos un icono y los textos «Aurora» / «Catalyst», y la pestaña del navegador dice «Frontend» con el favicon por defecto.

Evidencia: frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts:33-40 (icono lucideCommand y textos fijos); frontend/src/index.html:5 (<title>Frontend</title>). El selector de paleta ya se oculta con environment.appearance.themeSelector (false en environment.prod.ts:25).

Hecho cuando: cada instalación declara en su environment el nombre, el subtítulo y el logo, y la barra lateral y la pestaña del navegador los muestran.

Enfoque inicial (a confirmar al empezar): ampliar el bloque appearance que ya existe con brand { name, subtitle?, logo? }; el logo vive en public/assets/brand/. Descartado de momento: guardarlo en el key-value del BC tools (parpadeo al cargar y una petición más antes de pintar).

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/layout/**/*.spec.ts --watch=false
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El environment declara appearance.brand con nombre, subtítulo opcional y logo opcional
- [ ] #2 La cabecera de la barra lateral muestra el logo y los textos de appearance.brand; sin logo se mantiene el icono actual
- [ ] #3 El título de la pestaña del navegador usa el nombre de appearance.brand
- [ ] #4 El selector de paleta sigue controlado por appearance.themeSelector
- [ ] #5 La pestaña del navegador usa el favicon de appearance.brand.favicon; sin favicon se mantiene favicon.ico
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
