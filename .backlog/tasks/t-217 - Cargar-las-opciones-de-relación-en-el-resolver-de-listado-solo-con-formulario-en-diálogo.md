---
id: T-217
title: >-
  Cargar las opciones de relación en el resolver de listado solo con formulario
  en diálogo
status: To Do
assignee: []
created_date: '2026-09-28 22:21'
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

Test command: pnpm --dir packages/cli test test/codegen/frontend/list-resolver-options-dialog-gate.test.ts

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/test/codegen/frontend/list-resolver-options-dialog-gate.test.ts
- packages/cli/test/codegen/frontend/__fixtures__/snapshots/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con formulario de página, el ListResolver generado no emite cargadores <rel>Options ni sus campos en el tipo y el forkJoin
- [ ] #2 Con formulario en diálogo, el ListResolver generado sigue emitiendo los cargadores de opciones que lee el componente de listado
- [ ] #3 Los resolvers New y Detail generados no cambian en ninguno de los dos modos
- [ ] #4 Un test sobre la plantilla falla si el ListResolver vuelve a emitir opciones con formulario de página
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
