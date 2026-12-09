---
id: T-402
title: Dar entrada de menú al listado de informes o retirar su ruta
status: Done
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T15:42:00Z'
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
- blueprint/reporting/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Decisión del responsable registrada en las notas: entrada de menú o retirada de la ruta
- [x] #2 Ninguna ruta de reporting queda sin entrada de navegación
- [x] #3 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #4 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión del responsable (2026-11-15): añadir entrada de menú «Informes» en el submenú «Report manager», junto a «Categorías» (url /reporting/report, permiso reporting.report.access). La ruta se mantiene: es la única pantalla que edita los metadatos de un informe.

Evidencia:
- AC2: reporting.navigation.ts (copia y plantilla) enlaza '' (/reporting), report-category y report; las tres rutas de reporting.routes.ts tienen entrada. Etiqueta «Definiciones de reporte» / «Report definitions» (navigation.Reports y reporting.report.Title, copia y plantilla); icono lucideFileText registrado en reporting-icons.providers.ts.
- AC3: processes — reporting no tiene processes.yaml: sin cambios. Reglas — br:check --working-tree marca BR-REPORT-CATEGORY-001/002 solo por ruta; el diff no toca color ni nombre de categoría: sin cambios.
- AC4: manual actualizado — capítulo nuevo report.md (es, en) en blueprint/reporting/manual y en la plantilla del CLI; manual:compile: 2 language(s), 794 section(s), exit 0.
- DoD1: ng test --include=src/app/domains/admin/apps/reporting/**/*.spec.ts: 14 ficheros, 255 tests en verde.
- DoD2: prettier --check en verde sobre los ficheros front tocados; sin barrels nuevos.
Hallazgos fuera de alcance: el formulario de reporte exige categoryId y selection sin campo para ninguno (report-form.component.ts:267,270): crear un reporte desde la pantalla no es posible; muchas etiquetas de reporting.report sin traducir en es.json/en.json; nav-user.spec.ts:83 rompe la compilación de tests del sidebar (TS7053, ajeno al diff).

## Registro de ejecución

- **Modo:** supervisada — la tarea exigía una decisión del responsable (entrada de menú o retirada de la ruta)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #719

Seguimiento: T-407 limita la edición a los campos que sobreviven al arranque y muestra selection en solo lectura.
<!-- SECTION:NOTES:END -->
