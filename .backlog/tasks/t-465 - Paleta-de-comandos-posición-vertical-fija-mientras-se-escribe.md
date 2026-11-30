---
id: T-465
title: 'Paleta de comandos: posición vertical fija mientras se escribe'
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-30T21:58:41Z'
updated_date: '2026-11-30T21:59:32Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:headless
  - bc:framework
milestone: m-11
dependencies: []
priority: medium
type: bug
ordinal: 339001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al abrir la paleta de comandos y escribir, la caja cambia de posición vertical en cada cambio de resultados para seguir centrada. El salto marea al usuario.

Evidencia: hlm-command-dialog no pasa positionStrategy al diálogo de Spartan Brain, que entonces usa global().centerHorizontally().centerVertically() (node_modules/@spartan-ng/brain/fesm2022/spartan-ng-brain-dialog.mjs:221). El overlay del CDK recentra la caja cada vez que cambia la altura de la lista.

Hecho cuando: el borde superior de la paleta queda fijo mientras se escribe; solo crece o encoge la lista hacia abajo.

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/command-palette/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/modules/command-palette/command-palette.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La paleta se abre con su borde superior anclado a una distancia fija del borde superior de la ventana, no centrada en vertical
- [ ] #2 Al escribir y cambiar el número de resultados, el borde superior de la paleta no se mueve
- [ ] #3 Sigue centrada en horizontal y el resto de diálogos de la aplicación no cambia de posición
- [ ] #4 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
