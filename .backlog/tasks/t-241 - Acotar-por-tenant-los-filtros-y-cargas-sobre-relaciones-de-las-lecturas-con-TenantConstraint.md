---
id: T-241
title: >-
  Acotar por tenant los filtros y cargas sobre relaciones de las lecturas con
  @TenantConstraint
status: Done
assignee: []
created_date: '2026-10-05 12:14'
updated_date: '2026-10-19 11:57'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:core-back'
dependencies:
  - T-175
references:
  - T-175
priority: high
type: bug
ordinal: 112001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: @TenantConstraint solo añade el filtro de tenant al where raíz. Un cliente puede poner una relación dentro de where (se compila como EXISTS sin filtro de tenant) o pedir relations anidadas, y alcanzar filas de otros tenants: por ejemplo legalEntity -> businessPartners -> partnerPaymentMethods.iban, con total/count como oráculo de sí o no.
Evidencia: judgment-day de T-175 (2026-10-05), verificado en packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:201-205 y packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:490-497; /code-review high cuenta 18 lecturas con @TenantConstraint expuestas, entre ellas las estándar de partner-contact. T-175 lo cerró solo en las lecturas -tenant de supplier-document con una lista permitida local (businessPartnerPortalAssertTenantReadStatement).
Hecho cuando: ninguna lectura con @TenantConstraint deja llegar una relación (en where, relations u order) a filas fuera del tenant de quien llama, y la regla vive en core-back, no copiada en cada BC.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts
- packages/core-back/src/domain/persistence/query-dsl/
- packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/functions/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una lectura con @TenantConstraint rechaza o acota por tenant una relación dentro de where, en relations y en una ruta de order, con test que falla si se quita la protección
- [x] #2 Las lecturas estándar de partner-contact no permiten el oráculo legalEntity -> businessPartners -> partnerPaymentMethods, con e2e
- [x] #3 Existe una decisión escrita sobre si la lista permitida local de supplier-document (T-175) se retira o se conserva
- [x] #4 Las pantallas de administración que hoy usan relations u order con punto siguen funcionando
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
Evidencia de los criterios (rama task/T-241, cambio OpenSpec scope-tenant-constraint-relations):
- AC1: packages/core-back/src/domain/decorators/tenant-constraint.decorator.spec.ts — rechazo de una relación en where (incl. and/or/not), relations, order con punto, aggregation y argumento field; cada caso comprueba que el método no se ejecuta y falló antes del clasificador.
- AC2: backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts — oráculo businessPartner -> legalEntities -> businessPartners -> partnerPaymentMethods rechazado en paginate, get, find, find-by-id, update y delete-by-id, en query y constraint, REST y GraphQL; más el exploit de aggregation + relations.
- AC3: openspec/changes/scope-tenant-constraint-relations/design.md D5 — la lista local se reduce a la regla de notes; las relaciones las rechaza core-back. BR-BPP-SUPPLIER-DOCUMENT-010 se deroga en /business-rules:promote.
- AC4: e2e con la forma exacta de la lista de admin (relations, búsqueda y orden por businessPartner.tin, tenant.name, account.email y rowId) y guardado por update-by-id; comprobación manual en measurements/ac4-manual-check.md.

## Registro de ejecución

- **Modo:** supervisada — toca packages/core-back (SUPERVISED_ONLY_PATHS)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: code-review, judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #481
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-19 10:41
---
PR mergeado: tarea completada.
---

created: 2026-10-19 11:28
---
Done escrito a mano revertido a In Progress: la rama task/T-241 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-19 11:57
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
