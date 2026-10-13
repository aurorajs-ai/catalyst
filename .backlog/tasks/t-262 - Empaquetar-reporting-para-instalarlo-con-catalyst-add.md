---
id: T-262
title: Empaquetar reporting para instalarlo con catalyst add
status: Done
assignee: []
created_date: '2026-10-12 21:11'
updated_date: '2026-10-13 16:37'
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
- [x] #1 reporting es un paquete de catalyst add con backend y frontend
- [x] #2 Sobre catalyst new + add identity, add reporting compila con nest build y ng build sin ediciones a mano
- [x] #3 Con production-planning instalado, el informe de rendimiento de producción aparece y se ejecuta
- [x] #4 El job scaffold-build-check compila también el montaje con reporting
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea; toca packages/cli y backend
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #445
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 16:16
---
Evidencia de los criterios (rama task/T-262):
- #1 Paquete reporting con back y front: PACKAGES en packages/cli/src/generator/domain/config.ts (halves back+front); instaladores installers/reporting.ts y installers/front/reporting.ts; packager scripts/packager/{backend,frontend}/reporting.mjs.
- #2 App de prueba (catalyst new + add identity + add reporting, CLI de la rama, sin ediciones a mano): nest build exit 0, carga del grafo de módulos exit 0, ng build exit 0.
- #3 App de prueba con production-planning sobre BD desechable t262_scratch (ya borrada): arranca; el cargador siembra los 3 informes de sistema del cubo reporting.production-planning.production-performance; get-reporting-catalog los lista; execute-report de «Rendimiento por producto, equipo y proceso» y de los otros dos devuelve HTTP 201 con columnas product/equipment/process/kilos/hours/kg_per_hour (0 filas: sin datos). Requisito previo de datos, no de código: la cuenta admin necesita un tenant (BR-REPORT tenant-scoping-always), creado y asignado por la API de IAM.
- #4 .github/workflows/scaffold-build-check.yml compila tras add reporting y tras add production-planning.
- Defectos encontrados en tiempo de ejecución y corregidos: respaldo del pool de informes a DB_* inexistentes (ahora DATABASE_*); row_id de reporting sin identidad pese a autoIncrement: true en el YAML (esquemas + migración solo de snapshot, reencadenada tras main).
- DoD: pnpm test:packager 330 pass; pnpm cli:test 3662 passing, lint 0 errores; Prettier limpio en los ficheros escritos a mano; hr:lint-barrels sin violaciones en el pre-commit; espejo regenerado al final.
---

created: 2026-10-13 16:17
---
PR: https://github.com/avvale/aurora-catalyst/pull/445
---

created: 2026-10-13 16:37
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
