---
id: T-402
title: Dar entrada de menú al listado de informes o retirar su ruta
status: In Progress
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T11:27:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:reporting
dependencies: []
priority: low
type: bug
ordinal: 274001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de listado de informes (/reporting/report) existe pero ningún menú ni enlace lleva a ella; solo se abre con la URL.
Evidencia: reporting.routes.ts declara la ruta 'report'; reporting.navigation.ts solo enlaza /reporting y Categorías. Sin entrada de navegación no puede tener capítulo de manual (manual:compile lo exige). Detectado en PR #713.
Hecho cuando: el responsable decide si la pantalla lleva entrada en el menú «Report manager» o si la ruta sobra, y el cambio está en la plantilla del paquete reporting y en su copia.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/reporting/**/*.spec.ts --watch=false

Files to touch:
- packages/cli/src/templates/frontend/packages/reporting/src/app/domains/admin/apps/reporting/reporting.navigation.ts
- packages/cli/src/templates/frontend/packages/reporting/src/app/domains/admin/apps/reporting/reporting.routes.ts
- frontend/src/app/domains/admin/apps/reporting/reporting.navigation.ts
- frontend/src/app/domains/admin/apps/reporting/reporting.routes.ts
- cliter/reporting/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Decisión del responsable registrada en las notas: entrada de menú o retirada de la ruta
- [ ] #2 Ninguna ruta de reporting queda sin entrada de navegación
- [ ] #3 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión del responsable (2026-11-15): añadir entrada de menú «Informes» en el submenú «Report manager», junto a «Categorías» (url /reporting/report, permiso reporting.report.access). La ruta se mantiene: es la única pantalla que edita los metadatos de un informe.
<!-- SECTION:NOTES:END -->
