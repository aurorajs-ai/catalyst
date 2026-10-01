---
id: T-226
title: >-
  Quitar splitting: false del target de tests cuando angular-cli corrija los
  chunks compartidos
status: To Do
assignee: []
created_date: '2026-10-01 07:59'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:frontend'
dependencies: []
references:
  - 'https://github.com/angular/angular-cli/issues/33728'
  - 'https://github.com/avvale/aurora-catalyst/pull/369'
priority: low
type: chore
ordinal: 98001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: frontend/angular.json desactiva el code splitting del builder de tests (`"splitting": false`) para evitar fallos intermitentes. Esa opción ya es deprecated en @angular/build 22.2 y desaparecerá en una versión futura.

Evidencia: medido en T-222 (PR #369). Con @angular/build 22.2.0 y Vitest 5.0.2, `--splitting=true` falla 4 de 8 ejecuciones (enum-cell con NG0201, series-report-widget); con `splitting: false` pasa 8 de 8. Origen: angular/angular-cli#33728.

Hecho cuando: una versión de @angular/build corrige el fallo y la suite pasa de forma estable sin la opción.

Condición para empezar: no trabajar ni encolar hasta que el changelog de @angular/build anuncie el arreglo, o hasta que la opción desaparezca. Una ejecución en verde no prueba nada: el fallo es intermitente.

Test command: pnpm --filter aurora-front test --watch=false

Files to touch:
- frontend/angular.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 frontend/angular.json ya no declara la opción splitting en el target test
- [ ] #2 Con el splitting activado, pnpm --filter aurora-front test --watch=false pasa en al menos 8 ejecuciones seguidas
- [ ] #3 El espejo del packager está regenerado y pnpm test:packager pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
