---
id: T-199
title: >-
  Widgets del dashboard que consumen los datos de un informe elegido por el
  usuario
status: Done
assignee: []
created_date: '2026-09-25 09:09'
updated_date: '2026-09-25 20:26'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:dashboard'
dependencies: []
references:
  - T-195
priority: low
type: feature
ordinal: 74001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un widget del dashboard no puede consumir los datos de un informe elegido por el usuario. dashboard/layout-item solo guarda widgetId y la posición, así que una instancia colocada no tiene dónde guardar a qué informe se enlaza.
Evidencia: blueprint/dashboard/layout-item.aurora.yaml (campos id, layoutId, widgetId, x, y, cols, rows, sort). El motor de informes ya cubre su parte desde T-195 (PR #322): ejecución por reportId, filtros declarados del cubo en tiempo real y resultado tipado columns/rows, con la visibilidad del catálogo y los permisos del cubo. La fuente de datos de widget kind observable (widget-data-source-runner.ts) puede llamar a la mutación reportingExecuteReportReport.
Hecho cuando: un usuario añade al dashboard un widget, elige un informe que ve en el catálogo, y el widget consume sus datos (columna, fila o serie) y sus filtros, sin salir de lo que el informe da.
Alcance fijado con el responsable: el widget solo opera con lo que devuelve el informe; no elige dimensiones ni medidas.
Aviso: la configuración por instancia en layout-item es una convención nueva del dashboard y pasa por la puerta de artefactos arquitectónicos antes de construirse.

Test command: pnpm --filter aurora-back test -- src/@app/dashboard/

Files to touch:
- blueprint/dashboard/layout-item.aurora.yaml
- backend/src/@app/dashboard/layout-item/
- frontend/src/@aurora/modules/widget/
- frontend/src/@aurora/modules/dashboard/
- frontend/src/app/domains/admin/apps/dashboard/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una instancia de widget en el dashboard guarda su configuración, incluido el reportId del informe que consume
- [x] #2 Al añadir el widget, el usuario elige el informe entre los que ve en el catálogo
- [x] #3 El widget ejecuta el informe por reportId y consume sus columns y rows
- [x] #4 El widget puede aplicar los filtros que declara el cubo del informe
- [x] #5 Un informe que el usuario deja de ver no se ejecuta desde el widget (la ejecución aplica la visibilidad del catálogo)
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
Explore (2026-09-25), decisiones con el responsable: convención config jsonb opaco por instancia en dashboard/layout-item (consentimiento explícito dado en la puerta de artefactos arquitectónicos); contrato versionado + validateConfig(config, reportColumns) en la definición de cada widget, en código (sin catálogo de esquemas en BD); backend no valida config. Widgets: Dato (fila + N columnas, comparación con periodo anterior), Serie (línea o barras), Tabla (top N). Periodos relativos: rolling {amount, unit} o calendar {unit, offset 0|-1}, semana desde lunes. Orden de filas = responsabilidad de quien define el informe, sin red. Enlace al informe (4a): el catálogo lee ?reportId= y lo selecciona al cargar.

Seguimiento aplazado (4b): abrir el informe desde el widget CON el periodo del widget aplicado. Razón: duplica el cálculo del periodo relativo en el visor; solo compensa si hay demanda. Punto de entrada: ReportFilterFormComponent (frontend/src/@aurora/modules/report-viewer/report-filter-form.component.ts:89, sin valor inicial) y la ejecución inicial de report-viewer.component.ts.

Evidencia de los criterios (rama task/T-199, verificación de conformidad 7.2 + judgment-day aprobado en 3 rondas): #1 config jsonb en layout-item (migración 20260925115936_add-dashboard-layout-item-config), el handler save-my-layout reenvía config (test del handler), my-layout lo devuelve; #2 paso de configuración del diálogo del catálogo + editor con informes de queryReportCatalog (widget-catalog-dialog.component.spec, report-widget-config-editor.component.spec); #3 los tres widgets ejecutan makeExecuteReportFn({ id: reportId }) y pintan columns/rows (value/series/table-report-widget.component.spec, test del reportId en la petición); #4 periodos relativos sobre los filtros dateRange/within del cubo (relative-period.spec, editor spec); #5 la ejecución aplica la visibilidad del catálogo (404) y el widget muestra 'informe no disponible' (report-widget-failure-states.spec).

Límite conocido (teórico, sin incidente): la comparación del widget Dato empareja la fila anterior por TODAS sus dimensiones; en un informe agrupado por una dimensión de tiempo (p. ej. mes) nunca coincide y se ve 'comparación no disponible'. Hoy no existe ningún cubo con dimensión temporal. Punto de entrada: findComparisonRow en frontend/src/app/domains/admin/apps/reporting/widgets/value-report-widget.component.ts.

PR #326 abierta a main (https://github.com/avvale/aurora-catalyst/pull/326). DoD: tests acotados en verde (backend con `npx vitest run src/@app/dashboard/` desde backend/, porque `pnpm --filter aurora-back test -- ruta` ejecuta la suite entera); Prettier limpio en los ficheros escritos a mano (solo fallan 4 generados); hr:lint-barrels sin violaciones nuevas; espejo del packager regenerado y test:packager 264/264. Pendiente tras el merge: archivar el change y promover sus 3 reglas (tarea 8.1) en una PR aparte.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #326
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 20:26
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
