---
id: T-485
title: Las cabeceras del listado distinguen cada relación y se leen enteras
status: To Do
assignee: []
created_date: '2026-12-10T14:41:02Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies:
  - T-482
references:
  - T-482
priority: medium
type: bug
ordinal: 358001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos fallos en las cabeceras del listado generado.
1. Si un módulo tiene varias claves ajenas al mismo destino, el generador da a todas la misma clave de traducción. Ejemplo: `searchItem`, `asyncItem` y `gridItem` salían las tres como «LargeCatalogItem».
2. Una cabecera más larga que la columna se corta sin tooltip. «Selector con búsqueda» y «Selector con búsqueda asíncrona» se ven iguales: «Selector con búsqued».

Evidencia: recorrido en el navegador de T-482 (2026-12-10), listado de relation-host-view del BC fixture. Causa del fallo 1: `__module_name__.columns.ts.eta:150` y `:167` forman la clave con el nombre del módulo destino (`targetPascal`), no con el nombre del campo; `:198`/`:214` repiten el patrón en has-one. T-482 corrigió a mano `relation-host-view.columns.ts` y `relation-host-dialog.columns.ts`; el próximo `catalyst generate` lo deshace.

Hecho cuando: cada columna de relación tiene una clave propia del campo y una cabecera cortada muestra su texto completo.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta
- packages/cli/test/codegen/frontend/
- frontend/src/@aurora/components/data-table/
- packages/cli/src/templates/frontend/application/src/@aurora/components/data-table/
- frontend/src/app/domains/admin/apps/fixture/
- frontend/public/i18n/fixture/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La plantilla de columnas forma la clave de cabecera de una relación many-to-one con el nombre del campo, con test de la plantilla que falla sin el arreglo
- [ ] #2 El caso has-one sigue la misma regla, con test
- [ ] #3 Una cabecera cortada muestra el texto completo al pasar el ratón, en el componente data-table y en su espejo del CLI
- [ ] #4 Tras regenerar el BC fixture, los ficheros columns.ts de relation-host-view y relation-host-dialog salen sin edición a mano y con claves distintas por campo
- [ ] #5 Comprobado en el navegador: el listado de relation-host-view muestra una cabecera distinta por relación y el texto completo de las cortadas
- [ ] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
