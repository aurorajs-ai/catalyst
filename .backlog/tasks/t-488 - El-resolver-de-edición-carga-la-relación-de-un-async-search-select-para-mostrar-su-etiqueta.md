---
id: T-488
title: >-
  El resolver de edición carga la relación de un async-search-select para
  mostrar su etiqueta
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-11T09:41:35Z'
updated_date: '2026-12-11T10:50:59Z'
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
- [x] #1 El resolver de edición generado pide la relación many-to-one de cada campo async-search-select, con un test de la plantilla que falla sin el arreglo
- [x] #2 Al abrir DEMO-VIEW-1 y DEMO-DIALOG-1 con LARGE-0333 guardado, el campo muestra «LARGE-0333 - LARGE item 0333» (comprobado en el navegador)
- [x] #3 Los resolvers generados de los BC instalados quedan regenerados y sin cambios ajenos a la relación
- [x] #4 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia (2026-12-11, rama task/T-488):
- AC1: resolvers.ts.eta (labelsFromRecord + recordLabelRelationEntries) nombra la many-to-one de cada async-search-select en el constraint del detalle y del i18n-new; tests en grid-select-element-picker-resolvers.test.ts fallaron antes del arreglo (3 rojos). La edición en diálogo (list.component.ts.eta) pide la relación y siembra la fila con useAsyncSearchList.seed (nuevo, con 4 tests en use-async-search-list.spec.ts).
- AC2: comprobado en el navegador (app del worktree): DEMO-VIEW-1 y DEMO-DIALOG-1 muestran «LARGE-0333 - LARGE item 0333».
- AC3: regenerados fixture/relation-host-view, fixture/relation-host-dialog, tools/assistant-usage-policy, business-partner-portal/partner-payment-method y legal-entity; solo quedan la relación y la siembra. legal-entity ya la tenía a mano (.origin rechazados); revertidos min-w-40 y tools-icons ajenos.
- AC4: /processes:check sin cambios (catálogo válido; tools y business-partner-portal sin cambio de proceso; fixture y aurora sin processes.yaml). /business-rules:check: BR-BPP-PARTNER-PAYMENT-METHOD-001 y BR-TOOLS-ASSISTANT-USAGE-POLICY-001 coinciden por ruta, sin cambios (no tocan datos bancarios ni el cálculo del límite).
- AC5 pendiente: docs-from-spec modo B tras la fusión.
- Revisión: judgment-day (1 juez) APPROVED tras corregir un comentario; W1 (etiqueta con ruta de relación en diálogo) y W3 (tenant sin traversableInTenantScope) sin incidente, sin código (reglas de oro 1-3); /code-review medium con los mismos dos hallazgos.

PR: https://github.com/aurorajs-ai/catalyst/pull/842

AC5: catalyst-docs-from-spec modo B sobre la PR #842 fusionada (613392f): sin cambios. Páginas revisadas: reference/module-yaml.md, guides/frontend/configure-a-frontend-module.md, concepts/frontend/form-field-widths.md, reference/query-statement.md (EN y ES). Hueco anterior al cambio, sin incidente: module-yaml.md:118 dice que un async-search-select con etiqueta de ruta de relación recarga su valor al abrir el registro; en modo diálogo no lo hace (W1 del juez).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised, sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #842
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T10:50:59Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
