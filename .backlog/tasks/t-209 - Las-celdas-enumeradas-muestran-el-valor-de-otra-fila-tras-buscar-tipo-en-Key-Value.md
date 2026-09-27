---
id: T-209
title: >-
  Las celdas enumeradas muestran el valor de otra fila tras buscar (tipo en
  Key-Value)
status: In Progress
assignee: []
created_date: '2026-09-27 17:11'
updated_date: '2026-09-27 17:49'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:tools'
dependencies: []
references:
  - T-201
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el listado de Key-Value, después de buscar, la columna del tipo muestra un tipo que no es el de la fila. La clave `BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID` tiene `type = STRING` en la base de datos, pero tras la búsqueda la celda muestra «Array (JSON)».

Evidencia: sesión de T-201 (2026-09-27), observado por el dueño en la pantalla; el valor en `tools_key_value` es `STRING` (medido con `pnpm db:query`). Hipótesis SIN medir: `EnumCell` (`frontend/src/@aurora/components/data-table/cells/enum-cell.component.ts`) calcula la etiqueta con un `computed` sobre `this.context.getValue()`; el contexto se captura al crear el componente y no es un signal, así que si la tabla reutiliza la instancia de la celda para otra fila tras la búsqueda, la etiqueta no se recalcula. Si se confirma, afecta a todas las columnas enumeradas de todos los listados.

Hecho cuando: el fallo está reproducido con un test que falla antes del arreglo; tras buscar o cambiar de página, cada celda enumerada muestra el valor de su propia fila; si la causa está en un componente compartido de `@aurora`, se arregla allí y no en cada listado.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/data-table/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/data-table/
- frontend/src/app/domains/admin/apps/tools/key-value/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un test reproduce el fallo (falla antes del arreglo): tras cambiar las filas de la tabla, la celda enumerada muestra el valor de la fila anterior
- [ ] #2 Tras buscar en el listado de Key-Value, la columna Tipo muestra el tipo real de cada clave
- [ ] #3 El arreglo vive en el componente compartido si la causa está en él, y cubre todas las columnas enumeradas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
