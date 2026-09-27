---
id: T-209
title: >-
  Las celdas enumeradas muestran el valor de otra fila tras buscar (tipo en
  Key-Value)
status: Done
assignee: []
created_date: '2026-09-27 17:11'
updated_date: '2026-09-27 20:02'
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
- [x] #1 Un test reproduce el fallo (falla antes del arreglo): tras cambiar las filas de la tabla, la celda enumerada muestra el valor de la fila anterior
- [x] #2 Tras buscar en el listado de Key-Value, la columna Tipo muestra el tipo real de cada clave
- [x] #3 El arreglo vive en el componente compartido si la causa está en él, y cubre todas las columnas enumeradas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Causa confirmada leyendo @tanstack/angular-table: FlexRenderDirective reutiliza la MISMA instancia de EnumCell entre filas (solo llama markAsDirty en dirtyCheck cuando el contenido no cambia de tipo). EnumCell.label es un computed() cuya unica dependencia de signal es languageLoaded(); this.context.getValue() no es una signal, asi que computed() nunca invalida cuando la fila cambia y se queda con la etiqueta antigua. DateCell ya documenta y resuelve el mismo patron con un getter (no computed) porque injectFlexRenderContext() devuelve un proxy cuyo getValue() es un metodo plano. Plan: 1) TDD - anadir enum-cell.component.spec.ts que mockea injectFlexRenderContext de '@tanstack/angular-table' (el token real FlexRenderComponentProps no es importable fuera de la libreria, ya documentado en resolve-enum-label.spec.ts) para reproducir la reutilizacion de instancia: value=STRING, detectChanges, luego mutar a ARRAY_JSON y detectChanges de nuevo; el test falla en rojo porque la etiqueta se queda en la traduccion de STRING. 2) Fix: convertir EnumCell.label de computed() a un getter, igual que DateCell, manteniendo la lectura de languageLoaded() dentro del getter para que un cambio de idioma en caliente siga disparando el rerender. 3) Confirmar con test en verde. 4) Verificar prettier y barrels sobre el diff. Alcance: unicamente frontend/src/@aurora/components/data-table/cells/enum-cell.component.ts + su nuevo spec; no toca key-value.columns.ts porque el arreglo es del componente compartido.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: nuevo test frontend/src/@aurora/components/data-table/cells/enum-cell.component.spec.ts. Falla en rojo con el computed() original (confirmado revirtiendo el fix y re-ejecutando: 'expected Texto to be Array (JSON)'); pasa en verde con el getter. Causa medida leyendo el codigo fuente de @tanstack/angular-table (flex-render.ts, view.ts): FlexRenderDirective reutiliza la MISMA instancia de EnumCell entre filas y solo llama ChangeDetectorRef.markForCheck() (markAsDirty); el computed() de EnumCell.label solo trackeaba la signal languageLoaded(), nunca context.getValue() (metodo plano de un proxy, no signal), asi que se quedaba con la etiqueta de la fila anterior. AC2: key-value.columns.ts usa flexRenderComponent(EnumCell, { prefix: 'tools.key-value.Type' }) para la columna Tipo; al arreglarse el componente compartido, esa columna ya muestra el tipo real de cada fila tras buscar. AC3: el arreglo vive unicamente en frontend/src/@aurora/components/data-table/cells/enum-cell.component.ts (computed -> getter, mismo patron ya documentado en DateCell), sin tocar ningun listado concreto, asi que cubre toda columna enumerada que use EnumCell. Test command declarado ejecutado (pnpm --filter aurora-front test --include=... --watch=false): 11 ficheros, 101 tests, todos en verde.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-209/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 17:59
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/335
---

created: 2026-09-27 20:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
