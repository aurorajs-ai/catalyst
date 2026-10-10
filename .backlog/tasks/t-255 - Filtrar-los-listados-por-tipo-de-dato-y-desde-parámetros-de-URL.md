---
id: T-255
title: Filtrar los listados por tipo de dato y desde parámetros de URL
status: To Do
assignee: []
created_date: '2026-10-10 20:58'
updated_date: '2026-10-10 20:59'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
milestone: m-11
dependencies: []
priority: high
type: feature
ordinal: 125001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el filtro por columnas de los listados (`au-table-filters`) solo ofrece texto libre con operadores estrictos; no hay rango de fechas, rango numérico ni selector, y no se puede abrir un listado ya filtrado desde un enlace.
Evidencia: T-153 (cola de revisión de facturas) no se puede cumplir con el filtro actual; `ColumnDefinition` (`frontend/src/@aurora/components/data-table/types.ts`) no lleva el tipo de dato y `__module_name__.columns.ts.eta` no lo emite; `build-filter-where.ts` solo traduce a `iLike`/`eq`/`gt`/`lt`.
Hecho cuando: cada columna filtrable muestra el control que corresponde al tipo de su propiedad en el YAML, y el listado aplica los filtros que llegan en los parámetros de la URL.

Allowed new artifacts: tipo de dato del filtro en la definición de columna, emitido por la plantilla de columnas desde el `type` del YAML (aprobado por el usuario en la sesión de T-153); sincronización de filtros con parámetros de URL en los listados.

Test command: pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/
- frontend/src/@aurora/components/data-table/
- frontend/src/@aurora/composables/presets/
- frontend/src/app/domains/admin/apps/
- .claude/skills/catalyst-schema/front-presentation.md
- frontend/.claude/skills/catalyst-data-table-management/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La plantilla de columnas emite el tipo de dato de cada columna filtrable a partir del type de la propiedad en el YAML
- [ ] #2 Una columna de fecha se filtra por rango de fechas con selector (gte/lte, límites incluidos)
- [ ] #3 Una columna numérica o decimal se filtra por rango desde/hasta (gte/lte, límites incluidos)
- [ ] #4 Una columna booleana o enum se filtra con un selector de valores
- [ ] #5 Los filtros activos se reflejan en los parámetros de la URL y un listado abierto con esos parámetros aplica los filtros al cargar
- [ ] #6 Las columnas de todos los listados están regeneradas y los ficheros .origin conciliados
- [ ] #7 La skill de tablas documenta los tipos de filtro y el formato de los parámetros de URL
- [ ] #8 Revisión visual hecha por una persona
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
