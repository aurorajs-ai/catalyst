---
id: T-195
title: Base sólida y extensible del motor de informes
status: In Progress
assignee: []
created_date: '2026-09-24 22:40'
updated_date: '2026-09-24 22:40'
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
- cliter/reporting/
- .claude/skills/catalyst-report-creator/
- openspec/changes/harden-report-engine-extension-points/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tenantColumns es opcional por alias: un alias sin entrada no recibe predicado; BR-REPORT-001 actualizada
- [ ] #2 La ejecución recibe reportId y el backend carga la selección guardada; el cliente solo envía filtros, orden y paginación en tiempo real
- [ ] #3 El input de ejecución es GraphQL tipado (sin JSON) con un único tipo de filtro {id, operator, value} compartido por frontend y backend
- [ ] #4 El cubo declara filtros (CubeFilter) separados de las dimensiones, y el catálogo expone filterDescriptors derivados de ellos
- [ ] #5 Un registro de operadores con vocabulario WHERE_OPERATOR compila los filtros a SQL parametrizado; incluye eq, gte y rango sobre dos expresiones
- [ ] #6 Los filtros se compilan igual en modo client y server (WHERE antes de agrupar, HAVING para medidas)
- [ ] #7 Los filters y sort por defecto de la selección guardada se aplican y se combinan con los del usuario
- [ ] #8 Las medidas son una unión discriminada aggregate | ratio; ratio compila num / NULLIF(den, 0) y el guard de cardinalidad valida sus medidas base
- [ ] #9 resultMode viaja en el catálogo, el visor decide por él, y en modo server se envía la ordenación
- [ ] #10 Se retira la superficie muerta (params, constraint REST, timeGrains, displayName) y se corrige CONTEXT.md
- [ ] #11 La skill catalyst-report-creator y cube-authoring.md reflejan el nuevo contrato
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
