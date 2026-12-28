---
id: T-226
title: >-
  Quitar splitting: false del target de tests cuando angular-cli corrija los
  chunks compartidos
status: To Do
assignee: []
created_date: '2026-10-01T07:59:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.015Z'
labels:
  - tier:minor
  - path:direct
  - mode:supervised
  - bc:frontend
dependencies: []
references:
  - https://github.com/angular/angular-cli/issues/33728
  - https://github.com/aurorajs-ai/catalyst/pull/369
priority: low
type: chore
ordinal: 98001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: frontend/angular.json desactiva el code splitting del builder de tests (`"splitting": false`) porque con él la suite falla. Esa opción ya es deprecated desde @angular/build 22.2 y desaparecerá en una versión futura.

Evidencia (T-222, PR #369): con @angular/build 22.2.0 y Vitest 5.0.2, `--splitting=true` falla 4 de 8 ejecuciones (enum-cell con NG0201, series-report-widget); con `splitting: false` pasa 8 de 8. Origen: angular/angular-cli#33728.

Evidencia (2026-12-23): con @angular/build 22.3.2 y Vitest 5.1.2, `--splitting=true` falla 5 de 5 ejecuciones (de 14 a 33 tests de 5008; siempre enum-cell y use-url-working-state, con `toast.warning is not a function`); con `splitting: false` pasa 4 de 4.

Hecho cuando: una versión de @angular/build o de Vitest corrige el fallo y la suite pasa de forma estable sin la opción.

Condición para empezar: no esperar al changelog, porque el de 22.2.0 ya da el fallo por resuelto con Vitest 5 y #33728 está cerrado. En cada actualización de @angular/build o de Vitest, ejecutar `pnpm --filter aurora-front test --watch=false --splitting=true`. Empezar solo si pasan 8 ejecuciones seguidas (un fallo basta para descartar), o si la opción desaparece. Una sola ejecución en verde no prueba nada.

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
