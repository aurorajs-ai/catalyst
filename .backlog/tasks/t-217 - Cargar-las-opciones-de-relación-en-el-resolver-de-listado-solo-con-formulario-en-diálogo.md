---
id: T-217
title: >-
  Cargar las opciones de relación en el resolver de listado solo con formulario
  en diálogo
status: Done
assignee: []
created_date: '2026-09-28 22:21'
updated_date: '2026-09-28 23:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:cli'
milestone: m-13
dependencies: []
references:
  - T-210
priority: medium
type: bug
ordinal: 89001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el resolver de listado generado carga las opciones de cada relación con selector (`<rel>Options`) aunque el formulario se abra en su propia página. Con formulario de página, el componente de listado no las lee: cada visita al listado lanza una consulta completa por relación que nadie usa, y exige al usuario el permiso de lectura del módulo destino.
Evidencia: `__module_name__-list.component.ts.eta:97` solo usa las opciones si `dialogNeedsRelational` (diálogo y relaciones); `__module_name__.resolvers.ts.eta:245` las carga si `hasRelational`, sin mirar el diálogo. Medido en T-210: `business-partner.resolvers.ts` pide `purchasesFiscalPositionOptions` y `legalEntityOptions` en el listado y `business-partner-list.component.ts` no lee ninguna (los dos jueces de T-210 lo confirmaron).
Hecho cuando: el resolver de listado emite los cargadores de opciones con la misma condición que el componente de listado; los resolvers de alta y detalle no cambian.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/test/codegen/frontend/list-resolver-options-dialog-gate.test.ts
- packages/cli/test/codegen/frontend/__fixtures__/snapshots/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con formulario de página, el ListResolver generado no emite cargadores <rel>Options ni sus campos en el tipo y el forkJoin
- [x] #2 Con formulario en diálogo, el ListResolver generado sigue emitiendo los cargadores de opciones que lee el componente de listado
- [x] #3 Los resolvers New y Detail generados no cambian en ninguno de los dos modos
- [x] #4 Un test sobre la plantilla falla si el ListResolver vuelve a emitir opciones con formulario de página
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
Cambio en la plantilla resolvers.ts.eta: la variable listLoadsOptions es dialogEmitted y hasRelational, la misma condicion que dialogNeedsRelational del componente de listado. Con formulario de pagina el ListResolver conserva la forma con pagination y omite cargadores, campos del tipo y entradas del forkJoin. New y Detail no cambian. Test nuevo list-resolver-options-dialog-gate.test.ts con 4 casos. Ejecutado pnpm cli:test con 3429 pasando. Comprobacion de mutacion: con listLoadsOptions igual a hasRelational la suite sale con codigo 2 y fallan los casos de formulario de pagina. Un juez ciego de judgment-day en modo de juez unico confirmo AC1 a AC4 presentes sin hallazgos.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-217/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 22:54
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/347
---

created: 2026-09-28 23:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
