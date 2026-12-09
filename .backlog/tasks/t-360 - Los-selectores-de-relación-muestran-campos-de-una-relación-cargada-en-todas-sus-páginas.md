---
id: T-360
title: >-
  Los selectores de relación muestran campos de una relación cargada en todas
  sus páginas
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-03T22:54:00Z'
updated_date: '2026-12-09T23:15:42Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
  - bc:aurora
milestone: m-11
dependencies: []
references:
  - T-341
  - https://github.com/aurorajs-ai/catalyst/pull/833
  - https://github.com/aurorajs-ai/catalyst/pull/834
  - https://github.com/aurorajs-ai/docs/pull/34
priority: medium
type: enhancement
ordinal: 231001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un selector de relación no puede mostrar un campo de otra relación del destino. La plantilla de `front.displayField` solo acepta campos planos, y el selector asíncrono no envía `relations`, así que la relación llega a `null` en cada búsqueda y en «cargar más» (solo la semilla `initial` la trae).

Evidencia:
- IAG7 (T-341): el selector de partner muestra solo el NIF; la razón social vive en `tenant.name` (BR-BPP-001). `business-partner.aurora.yaml:12` declara `displayField: tin`; el patrón `\{(\w+)\}` de `expand-display-field-template.ts:26` y `PLACEHOLDER_GLOBAL_RE` de `display-field.ts` ignoran `{tenant.name}`.
- tradichem-production-planning T-12: el selector de campaña necesita «código — nombre del producto» (`productionOrderHeader.productId → product.name`). `use-async-search-list.ts`: `fetchPage` construye `{ where, offset, limit, order }` sin `relations`; `useGraphqlPaginate` ya lo acepta. La búsqueda por la relación ya funciona (`buildSearchWhere(q, ['code', 'product.name'])`).

Hecho cuando: un selector (plano o asíncrono) muestra un campo de una relación en todas sus páginas, declarado en el YAML.

A decidir en `/openspec-explore`: cómo declara el YAML las relaciones que carga el selector (regla de oro 1: el YAML declara, el framework no infiere). Una aplicación generada recibe el cambio con `catalyst upgrade` en `frontend/src/@aurora/lib/` (`use-async-search-list.ts`, `expand-display-field-template.ts`).

Test command: pnpm --dir packages/cli test src/generator/domain/display-field

Files to touch:
- packages/cli/src/generator/domain/display-field.ts
- packages/cli/src/templates/frontend/application/src/@aurora/lib/expand-display-field-template.ts
- packages/cli/src/templates/frontend/application/src/@aurora/lib/use-async-search-list.ts
- packages/cli/src/templates/codegen/partials/relationships/
- frontend/src/@aurora/lib/expand-display-field-template.ts
- frontend/src/@aurora/lib/use-async-search-list.ts
- blueprint/business-partner-portal/business-partner.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-form.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/features/partner-payment-method-form.component.ts
- .claude/skills/catalyst-schema/front-presentation.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un placeholder con punto (p. ej. {tenant.name}) se sustituye por el valor anidado; un tramo nulo produce cadena vacía
- [x] #2 Los placeholders planos existentes ({code} - {name}) siguen funcionando igual, con test que lo prueba
- [x] #3 UseAsyncSearchListConfig acepta relations opcional con la misma forma que useGraphqlPaginate
- [x] #4 fetchPage envía relations en la búsqueda y en «cargar más», con test que falla si se omite en cualquiera de las dos; sin relations la consulta no cambia
- [x] #5 El YAML declara las relaciones que carga el selector; decisión y motivo registrados en el change
- [x] #6 Los widgets select, multiple-select y la familia search-select generan la etiqueta con la ruta anidada y cargan la relación declarada
- [x] #7 business-partner.aurora.yaml declara displayField '{tenant.name} ({tin})' y los dos formularios regenerados muestran la razón social
- [x] #8 front-presentation.md documenta la sintaxis con punto y cómo se declara la relación que la alimenta
- [x] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #10 Procesos y reglas de negocio de aurora revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #11 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #12 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Explore (2026-12-09): opción A elegida — la ruta con punto de front.displayField declara la relación que carga el selector; el generador deriva relations. Descartadas: clave aparte (duplica y falla en silencio) y solo a mano. Ruta corregida: el YAML es blueprint/business-partner-portal/business-partner.module.yaml (la descripción cita .aurora.yaml, renombrado). Change OpenSpec: display-field-relation-paths (rama task/T-360).

Revisiones (2026-12-09): procesos — business-partner-portal sin cambios (el diff solo cambia la etiqueta de un selector y la relación que carga; `pnpm processes:validate` OK), aurora sin cambios (no tiene processes.yaml). Reglas — `pnpm br:check --branch task/T-360` casa por directorio con reglas de supplier-document, purchase-invoice-header y partner-payment-method; ninguna gobierna la etiqueta de un selector: sin cambios en business-partner-portal y aurora. Manual — actualizado partner-payment-method (es, en); supplier-document sin cambios (no tiene selector de partner). 6.3: filtro de la lista verificado en navegador; el formulario se bloquea también en main (37.752 partners en search-select síncrono) → T-481.

Evidencia de los criterios (2026-12-09, PR #833):
- #1 y #2: `expand-display-field-template.spec.ts` (ruta con punto, tramo nulo = cadena vacía, placeholders planos sin cambios).
- #3 y #4: `use-async-search-list.spec.ts` (relations en la búsqueda y en «cargar más»; sin relations la consulta no cambia).
- #5: el placeholder con punto de `front.displayField` declara la relación (opción A); decisión en design.md D1, validación en `schema-loader.ts` (D3).
- #6: `display-field-relation-paths.test.ts` y `cross-schema-resolver.test.ts` (cargadores de opciones, useAsyncSearchList, filtro y recarga por ids del valor seleccionado; los módulos sin ruta quedan byte a byte iguales).
- #7: `business-partner.module.yaml` declara `'{tenant.name} ({tin})'`; los dos formularios regenerados llevan `toOptions: '{tenant.name} ({tin})'` y sus resolvers cargan `relations: { tenant: true }`. En el navegador se comprobó el filtro de la lista; el formulario no se pudo abrir porque también se bloquea en main (T-481).
- #8: `front-presentation.md`, sección del placeholder de ruta de relación.
- #12 queda para después de archivar el change (catalyst-docs-from-spec).

Juicio: judgment-day (dos jueces) + /code-review high → 4 hallazgos verificados; D6 rehecho con el propietario (recarga por ids desde el destino). Re-juicio 1 → 3 hallazgos (cargador, conservar ids, diálogo), arreglados. Re-juicio 2 → aprobado.

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/skills/` y cambia el contrato de generación de `packages/cli`
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #833

Archivo (2026-12-10, PR #834): change archivado en openspec/changes/archive/2026-12-10-display-field-relation-paths; specs sincronizadas (frontend-module-generator: 1 modificado + 9 añadidos; frontend-query-dsl-composition: 1 añadido). /business-rules:promote: sin cambios (la propuesta solo declara «mantiene» BR-BPP-001). Tarea 6.3 sin marcar: el formulario depende de T-481.

Documentación técnica (2026-12-10): actualizada en docs PR #34 con catalyst-docs-from-spec (modo A): referencia `reference/module-yaml` (sección «Claves de front») y guía `guides/frontend/configure-a-frontend-module` (paso 10), EN y ES; build y check:links en verde.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-09T14:17:22Z

---

Triaje corregido con el propietario (2026-12-09): tier:medium -> tier:complex. El change display-field-relation-paths cambia el contrato de generación (semántica de front.displayField y validación nueva en schema-loader.ts). Puerta de verificación: judgment-day con dos jueces + /code-review high.

---

created: 2026-12-09T23:11:12Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
