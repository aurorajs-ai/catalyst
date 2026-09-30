---
id: T-222
title: Actualizar Angular a 22.2.0
status: In Progress
assignee: []
created_date: '2026-09-30 07:30'
updated_date: '2026-09-30 07:31'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:frontend'
dependencies: []
priority: low
type: chore
ordinal: 94001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el frontend y core-front compilan contra Angular 22.1.x; la versión 22.2.0 ya está publicada.

Evidencia: frontend/package.json declara @angular/core ^22.1.5 y @angular/cli ^22.1.6; npm publica 22.2.0 de core, cdk, cli y build, y ng-packagr 22.2.3.

Hecho cuando: el frontend y core-front resuelven Angular 22.2.x, compilan y pasan sus tests.

Notas: es un salto minor, así que ng update puede traer migraciones. ng-packagr sube a la vez en core-front, y core-front necesita `pnpm --filter @aurorajs.dev/core-front update` porque sus peers >=22.0.0 no re-resuelven con un install normal. El peer warning de @nx/angular vía @spartan-ng/cli es preexistente y benigno.

Test command: pnpm --filter aurora-front test --watch=false

Files to touch:
- frontend/package.json
- packages/core-front/package.json
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 frontend/package.json declara @angular/* 22.2.x, con @angular/cdk en la última 22.2 publicada
- [ ] #2 packages/core-front/package.json sube ng-packagr a 22.2.x y el lockfile resuelve @angular/* 22.2.x también para core-front
- [ ] #3 Las migraciones de ng update 22.2 (si las hay) están aplicadas o revisadas
- [ ] #4 El build de core-front y el build del frontend terminan sin errores
- [ ] #5 Los tests del frontend pasan
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
