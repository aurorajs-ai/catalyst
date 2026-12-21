---
id: T-521
title: Migrar gridstack de la versión 12 a la 14 en la rejilla del dashboard
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-21T09:05:46Z'
updated_date: '2026-12-21T09:38:04Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:dashboard
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/23
priority: low
type: chore
ordinal: 393001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: gridstack 14 rompe la compilación del frontend. Quita la opción `float` de `GridStackOptions`, de la que depende la gravedad vertical de la rejilla del dashboard, y añade tipos `null` nuevos. Mientras no se migre, el dashboard se queda en gridstack 12.

Evidencia: PR #23 de Dependabot (cerrado), job `app unit tests / front unit`: `TS2353: 'float' does not exist in type 'GridStackOptions'` y `TS2531: Object is possibly 'null'`. Uso de `float: false` en `dashboard-grid.component.ts:361`; su contrato, en `dashboard-grid.helpers.ts:94`.

Hecho cuando: el frontend usa gridstack 14 y el dashboard mantiene la misma colocación de widgets (gravedad vertical y empaquetado horizontal).

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/dashboard/**/*.spec.ts --watch=false

Files to touch:
- frontend/package.json
- pnpm-lock.yaml
- frontend/src/@aurora/modules/dashboard/components/dashboard-grid/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 frontend/package.json declara gridstack ^14 y pnpm-lock.yaml resuelve la 14
- [ ] #2 La gravedad vertical que daba float:false se mantiene con la API de gridstack 14, cubierta por un test que falla si los widgets dejan de compactarse hacia arriba
- [ ] #3 pnpm --filter aurora-front build compila sin errores y la suite del frontend pasa
- [ ] #4 Dashboard revisado en el navegador: añadir, mover y redimensionar widgets se comporta igual que con gridstack 12
- [ ] #5 Procesos y reglas de negocio de `dashboard` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #7 Manual de `dashboard` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
