---
id: T-488
title: >-
  El resolver de edición carga la relación de un async-search-select para
  mostrar su etiqueta
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-11T09:41:35Z'
updated_date: '2026-12-11T10:01:47Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies: []
references:
  - T-484
priority: high
type: bug
ordinal: 361001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al abrir un registro cuyo valor de `au-async-search-select` no está en la primera página de opciones, el campo muestra «Seleccionar» aunque el valor guardado es correcto. El usuario no ve qué tiene elegido.

Evidencia: recorrido en el navegador de T-484 (2026-12-11), BC fixture. DEMO-VIEW-1 guardado con LARGE-0333; al reabrirlo, `value()` = ...0333 pero `route.data.item.item.asyncItem` = null. El resolver de edición generado (`relation-host-view.resolvers.ts:145`, igual en relation-host-dialog) pide `relations` solo para las m2m y `gridItem`, no para `asyncItem`; la siembra del detail component (`linked`) queda sin registro. LARGE-0599 se veía porque está en la primera página.

Hecho cuando: un registro con un valor de async-search-select fuera de la primera página muestra su etiqueta al abrirse.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/src/
- frontend/src/app/domains/admin/apps/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El resolver de edición generado pide la relación many-to-one de cada campo async-search-select, con un test de la plantilla que falla sin el arreglo
- [ ] #2 Al abrir DEMO-VIEW-1 y DEMO-DIALOG-1 con LARGE-0333 guardado, el campo muestra «LARGE-0333 - LARGE item 0333» (comprobado en el navegador)
- [ ] #3 Los resolvers generados de los BC instalados quedan regenerados y sin cambios ajenos a la relación
- [ ] #4 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
