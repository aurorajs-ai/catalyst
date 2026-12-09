---
id: T-360
title: >-
  Los selectores de relación muestran campos de una relación cargada en todas
  sus páginas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-03T22:54:00Z'
updated_date: '2026-12-09T18:06:19Z'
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
- [ ] #1 Un placeholder con punto (p. ej. {tenant.name}) se sustituye por el valor anidado; un tramo nulo produce cadena vacía
- [ ] #2 Los placeholders planos existentes ({code} - {name}) siguen funcionando igual, con test que lo prueba
- [ ] #3 UseAsyncSearchListConfig acepta relations opcional con la misma forma que useGraphqlPaginate
- [ ] #4 fetchPage envía relations en la búsqueda y en «cargar más», con test que falla si se omite en cualquiera de las dos; sin relations la consulta no cambia
- [ ] #5 El YAML declara las relaciones que carga el selector; decisión y motivo registrados en el change
- [ ] #6 Los widgets select, multiple-select y la familia search-select generan la etiqueta con la ruta anidada y cargan la relación declarada
- [ ] #7 business-partner.aurora.yaml declara displayField '{tenant.name} ({tin})' y los dos formularios regenerados muestran la razón social
- [ ] #8 front-presentation.md documenta la sintaxis con punto y cómo se declara la relación que la alimenta
- [x] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #10 Procesos y reglas de negocio de aurora revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #11 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #12 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Explore (2026-12-09): opción A elegida — la ruta con punto de front.displayField declara la relación que carga el selector; el generador deriva relations. Descartadas: clave aparte (duplica y falla en silencio) y solo a mano. Ruta corregida: el YAML es blueprint/business-partner-portal/business-partner.module.yaml (la descripción cita .aurora.yaml, renombrado). Change OpenSpec: display-field-relation-paths (rama task/T-360).

Revisiones (2026-12-09): procesos — business-partner-portal sin cambios (el diff solo cambia la etiqueta de un selector y la relación que carga; `pnpm processes:validate` OK), aurora sin cambios (no tiene processes.yaml). Reglas — `pnpm br:check --branch task/T-360` casa por directorio con reglas de supplier-document, purchase-invoice-header y partner-payment-method; ninguna gobierna la etiqueta de un selector: sin cambios en business-partner-portal y aurora. Manual — actualizado partner-payment-method (es, en); supplier-document sin cambios (no tiene selector de partner). 6.3: filtro de la lista verificado en navegador; el formulario se bloquea también en main (37.752 partners en search-select síncrono) → T-481.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-09T14:17:22Z

---

Triaje corregido con el propietario (2026-12-09): tier:medium -> tier:complex. El change display-field-relation-paths cambia el contrato de generación (semántica de front.displayField y validación nueva en schema-loader.ts). Puerta de verificación: judgment-day con dos jueces + /code-review high.

---
<!-- COMMENTS:END -->
