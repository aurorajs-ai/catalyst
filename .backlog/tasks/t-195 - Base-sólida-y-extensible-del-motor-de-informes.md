---
id: T-195
title: Base sólida y extensible del motor de informes
status: Done
assignee: []
created_date: '2026-09-24 22:40'
updated_date: '2026-09-25 09:12'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:reporting'
milestone: m-24
dependencies: []
documentation:
  - .backlog/docs/tradichem/doc-11 - PRD_aurora_production_planning.md
priority: high
type: enhancement
ordinal: 70001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor de informes no soporta los primeros informes de producción (PRD Tradichem, sección Informes). Exige tenant en tablas sin tenant, no admite cocientes (kg/h) y la capa de filtros está diseñada en los dos lados pero no conectada.
Evidencia: report-cube.validator.ts:21 exige tenantColumns por alias; report-query.builder.ts:234 solo compila FN(expr); client-mode descarta filtros (execute-report.service.ts:108); el frontend envía filtros como Record y server-mode.ts:144 itera un array; filterDescriptors nunca se rellena; selection.filters/sort se validan y nunca se aplican; resultMode fijo a client en report-catalog.mappers.ts:146; el input GraphQL es JSON.
Hecho cuando: el motor ejecuta por id de informe con un contrato tipado y puntos de extensión para filtros, operadores y tipos de medida, sin funcionalidades sin caso.

Test command: pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/

Files to touch:
- backend/src/@aurora/modules/report-engine/
- backend/src/@app/reporting/
- backend/src/@api/reporting/
- frontend/src/@aurora/modules/report-viewer/
- frontend/src/app/domains/admin/apps/reporting/
- frontend/src/app/aurora.types.ts
- blueprint/reporting/
- .claude/skills/catalyst-report-creator/
- openspec/changes/harden-report-engine-extension-points/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tenantColumns es opcional por alias: un alias sin entrada no recibe predicado; BR-REPORT-001 actualizada
- [x] #2 La ejecución recibe reportId y el backend carga la selección guardada; el cliente solo envía filtros, orden y paginación en tiempo real
- [x] #3 El input de ejecución es GraphQL tipado (sin JSON) con un único tipo de filtro {id, operator, value} compartido por frontend y backend
- [x] #4 El cubo declara filtros (CubeFilter) separados de las dimensiones, y el catálogo expone filterDescriptors derivados de ellos
- [x] #5 Un registro de operadores con vocabulario WHERE_OPERATOR compila los filtros a SQL parametrizado; incluye eq, gte y rango sobre dos expresiones
- [x] #6 Los filtros se compilan igual en modo client y server (WHERE antes de agrupar, HAVING para medidas)
- [x] #7 Los filters y sort por defecto de la selección guardada se aplican y se combinan con los del usuario
- [x] #8 Las medidas son una unión discriminada aggregate | ratio; ratio compila num / NULLIF(den, 0) y el guard de cardinalidad valida sus medidas base
- [x] #9 resultMode viaja en el catálogo, el visor decide por él, y en modo server se envía la ordenación
- [x] #10 Se retira la superficie muerta (params, constraint REST, timeGrains, displayName) y se corrige CONTEXT.md
- [x] #11 La skill catalyst-report-creator y cube-authoring.md reflejan el nuevo contrato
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
## Evidencia de los criterios de aceptación

- CA1: report-cube.validator.ts ya no exige entrada por alias; report-tenant.scoper.ts solo filtra los alias declarados (tests cube.validator.spec y scoper.spec). El catálogo de reglas (blueprint/reporting/business-rules/report.md) se actualiza con /business-rules:promote tras archivar el change (tarea 12.1); la derogación está declarada en proposal.md.
- CA2: el handler de ejecución carga el informe por reportId y aplica la visibilidad del catálogo (reportingIsReportVisible); probado en interfaz real: payload {reportId, filters, sort, pagination}.
- CA3: ReportingExecuteReportInput tipado sin JSON en reporting-report.graphql; ReportFilter {id, operator, value} en backend y frontend.
- CA4: CubeFilter en report-cube.types.ts; el catálogo expone filterDescriptors.
- CA5: report-filter-operators.ts con eq, gte y within (vocabulario WHERE_OPERATOR).
- CA6: report-filter.compiler.ts, misma ruta en client y server.
- CA7: report-selection.merge.ts combina filtros y orden guardados con los del usuario.
- CA8: medidas aggregate | ratio con NULLIF; el guard de cardinalidad valida las bases.
- CA9: resultMode en ReportingCatalogReport; el visor decide por él y envía el orden en server.
- CA10: fuera params, constraint REST, timeGrains y displayName; CONTEXT.md corregido.
- CA11: catalyst-report-creator SKILL.md y cube-authoring.md actualizados; REGISTRY.md regenerado.

Además del alcance inicial, con acuerdo del responsable: registro único de cubos (forRoot/forFeature con DiscoveryService), cubos en @app/<bc>/shared/cubes/ (accounts-by-role movido a iam), borrado de informes huérfanos en el arranque y sin caché de ejecución en filas compartidas.

Verificación: backend 479 tests, frontend 132 tests, e2e del pipeline 3/3 contra la base de desarrollo, arranque real y ejecución desde /reporting. Revisión de seguridad sin hallazgos; judgment-day aprobado tras tres iteraciones de corrección; conformidad con la spec completa.

## Registro de ejecución

- **Modo:** supervisada — cambia el motor de informes del framework y toca `.claude/skills/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 14 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #322
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 09:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
