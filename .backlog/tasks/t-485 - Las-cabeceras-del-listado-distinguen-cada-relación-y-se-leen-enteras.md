---
id: T-485
title: Las cabeceras del listado distinguen cada relación y se leen enteras
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T14:41:02Z'
updated_date: '2026-12-11T10:11:55Z'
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
- [x] #1 La plantilla de columnas forma la clave de cabecera de una relación many-to-one con el nombre del campo, con test de la plantilla que falla sin el arreglo
- [x] #2 El caso has-one sigue la misma regla, con test
- [x] #3 Una cabecera cortada muestra el texto completo al pasar el ratón, en el componente data-table y en su espejo del CLI
- [x] #4 Tras regenerar el BC fixture, los ficheros columns.ts de relation-host-view y relation-host-dialog salen sin edición a mano y con claves distintas por campo
- [x] #5 Comprobado en el navegador: el listado de relation-host-view muestra una cabecera distinta por relación y el texto completo de las cortadas
- [x] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #8 En grid-elements-manager, la cabecera de la relación de custom-field-child con su padre sale traducida sin editar el JSON de i18n a mano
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
Evidencia (2026-12-11, rama task/T-485):
- AC1/AC2: __module_name__.columns.ts.eta forma la clave con toPascalCase(property.name), igual que la siembra de i18n (code-writer.ts:1485-1490). Tests nuevos en packages/cli/test/codegen/frontend/relation-column-header-key.test.ts (many-to-one con dos FK al mismo destino; has-one): rojo 2 failing antes del arreglo, verde después. pnpm cli:test: 5542 passing, 0 failing.
- AC3: data-table.component.ts pone [attr.title]=headerTooltipFor(header) en el <th>; 3 tests en data-table.component.spec.ts (19 passed). Espejo del CLI idéntico (diff -q sin diferencias).
- AC4: regenerados relation-host-view, relation-host-dialog y custom-field-child con el CLI del worktree; claves SelectItemId/SearchItemId/AsyncItemId/GridItemId, sin edición a mano.
- AC5: navegador, /fixture/relation-host-view en el worktree: 12 cabeceras distintas; las 6 cortadas tienen title con el texto completo (p. ej. «Selector con búsqueda asíncrona»).
- AC8: navegador, edición de custom-field-parent: la tarjeta de hijos muestra la cabecera «Padre» (clave ParentId), sin tocar el JSON de i18n.

- AC6 (sin cambios): el único BC del diff es fixture, que no tiene processes.yaml (pnpm processes:validate: 9 ficheros válidos). pnpm br:check lista 15 reglas BR-REPORT-* solo por el glob frontend/src/@aurora/components/data-table/**; el arreglo añade un title a la cabecera y no toca tenant, selección, límites ni exportación.
- AC7: pendiente hasta la fusión de la PR (modo B de catalyst-docs-from-spec lee la PR fusionada).

- Revisión: juez ciego (judgment-day, un juez, relanzado con skills) sin hallazgos y cinco criterios presentes. /code-review medium: hallazgo verificado — automation/en.json y fixture/en.json tenían traducida solo la clave del destino; se copió la traducción a la clave del campo (MachineId, CategoryId, FromStateId, ToStateId, StateId) y al espejo del CLI. business-partner-portal tiene traducciones distintas en las dos claves: al regenerar, la cabecera pasa a la de la clave del campo (anotado en la PR).
- DoD: pnpm cli:test 5542 passing; Prettier OK en el diff; hr:lint-barrels sin avisos en ficheros del diff (50 avisos previos en otros ficheros); packager sin deriva extra.
- PR: https://github.com/aurorajs-ai/catalyst/pull/840 (AC7 pendiente hasta la fusión).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #840

- AC7 (sin cambios): catalyst-docs-from-spec modo B sobre la PR #840 fusionada. Ninguna página de docs/src/content/docs/{en,es} describe el esquema antiguo de clave ni la cabecera del data-table; guides/frontend/configure-a-frontend-module.md:94 («keys derived from the bounded context, module, and aggregate names») sigue siendo exacta. Es un arreglo que restaura el comportamiento esperado.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-10T15:38:32Z

---

Ampliada por decisión del propietario en sesión (2026-12-10) con el fallo 6 del recorrido de T-482. Medido: custom-field-child.columns.ts:33 busca la clave fixture.custom-field-child.CustomFieldParent (nombre del módulo destino), pero frontend/public/i18n/fixture/es.json solo tiene custom-field-child.ParentId (nombre del campo). La plantilla de columnas forma la clave con el destino y la de i18n con el campo; por eso la cabecera sale sin traducir en la tarjeta grid-elements-manager de la edición de custom-field-parent. Misma causa que el fallo 1 de esta tarea: el arreglo de la clave por campo lo resuelve.

---

created: 2026-12-11T10:10:59Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
