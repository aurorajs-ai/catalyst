---
id: T-401
title: No generar menú de fila en listados sin acciones
status: Done
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T15:56:00Z'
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
Problema: en un listado de solo lectura (updateById y deleteById excluidos), cada fila muestra un menú de tres puntos que se abre vacío.
Evidencia: frontend/.../tools/assistant-usage/features/assistant-usage-list-actions-cell.component.ts:32 tiene un <hlm-dropdown-menu> vacío. La plantilla __module_name__-list-actions-cell.component.ts.eta oculta cada opción con updateByIdExcluded/deleteByIdExcluded, pero emite la celda y el menú siempre. Pasa en Uso y Conversaciones del asistente (PR #713).
Hecho cuando: el generador no emite la columna de acciones si no hay ninguna acción de fila; los módulos afectados se regeneran. La columna de selección queda fuera del alcance (ver notas).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con updateById y deleteById excluidos, el listado generado no tiene columna de acciones de fila
- [x] #2 Un test de la plantilla falla si se vuelve a emitir el menú vacío
- [x] #3 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #4 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Uso y Conversaciones del asistente regenerados sin columna de acciones de fila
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
Alcance (2026-11-15): la columna de selección se mantiene en todos los listados. Ningún código consume hoy la selección; su consumidor futuro es el borrado en masa. Cuando exista, se medirá en qué listados sobra la casilla. T-401 solo quita la columna de acciones de fila vacía.

Evidencia de los criterios (2026-11-15):
- #1: predicado hasRowActions (packages/cli/src/generator/domain/property-filters.ts) que comparten la plantilla del listado, front.handler.ts y features/index.ts.eta. Sin acción de fila, el generador no emite la columna actions, ni la celda, ni su export.
- #2: packages/cli/test/codegen/frontend/row-actions-gate.test.ts, 16 casos en modo view y dialog. Rojo antes de implementar: 4 fallos. Mutación sin isDetailAvailable: 2 fallos. pnpm cli:test: 5180 passing.
- #3 (cli): no existe el BC cli en blueprint/; sin cambios.
- #4 (tools): processes.yaml y business-rules de tools no describen el menú de fila; sin cambios. Lo mismo en automation y business-partner-portal. processes:validate y br:validate en verde.
- #5 (manual de tools): los capítulos assistant-usage y assistant-conversation ya dicen «solo lectura» y no nombran el menú; no hay tours; sin cambios.
- #6 (docs técnicas, aurora/docs): ninguna página dice que todo listado tiene columna de acciones; sin cambios. La spec frontend-module-generator y packages/cli/CLAUDE.md se actualizan en esta PR.
- #7: assistant-usage y assistant-conversation regenerados sin columna de acciones. También state-machine-history y purchase-invoice-trace, con el mismo menú vacío (decisión del usuario). northwind/shipment no se regenera: su celda tiene una acción «Ver» escrita a mano.
- Espejo del packager regenerado con scripts/packager/publish.mjs. tsc del front limpio. Prettier del front limpio. hr:lint-barrels: 38 avisos previos, ninguno en rutas del diff. packages/cli no aplica Prettier (82 de 84 tests ya fallan su chequeo).
- Verificación: judgment-day, un juez, APROBADO en ronda 2, y /code-review medium. 4 hallazgos corregidos, 2 refutados.

PR: https://github.com/avvale/aurora-catalyst/pull/720

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #720
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T15:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
