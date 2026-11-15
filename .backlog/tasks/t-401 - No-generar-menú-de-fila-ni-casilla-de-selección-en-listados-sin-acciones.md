---
id: T-401
title: No generar menú de fila ni casilla de selección en listados sin acciones
status: In Progress
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T11:24:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:cli
  - bc:tools
dependencies: []
priority: low
type: bug
ordinal: 273001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un listado de solo lectura (updateById y deleteById excluidos), cada fila muestra un menú de tres puntos que se abre vacío y una casilla de selección sin acciones.
Evidencia: frontend/.../tools/assistant-usage/features/assistant-usage-list-actions-cell.component.ts:32 tiene un <hlm-dropdown-menu> vacío. La plantilla __module_name__-list-actions-cell.component.ts.eta oculta cada opción con updateByIdExcluded/deleteByIdExcluded, pero emite la celda y el menú siempre; __module_name__-list.component.ts.eta emite HeadSelection/RowSelection siempre. Pasa en Uso y Conversaciones del asistente (PR #713).
Hecho cuando: el generador no emite la columna de acciones si no hay ninguna acción de fila, ni la columna de selección si ninguna acción usa la selección; los módulos afectados se regeneran.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list-actions-cell.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/test/
- frontend/src/app/domains/admin/apps/tools/assistant-usage/features/
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/features/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con updateById y deleteById excluidos, el listado generado no tiene columna de acciones de fila
- [ ] #2 Sin ninguna acción que use la selección, el listado generado no tiene columna de selección
- [ ] #3 Un test de la plantilla falla si se vuelve a emitir el menú vacío
- [ ] #4 Uso y Conversaciones del asistente regenerados sin menú vacío ni casilla
- [ ] #5 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
