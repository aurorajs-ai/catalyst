---
id: T-241
title: >-
  Acotar por tenant los filtros y cargas sobre relaciones de las lecturas con
  @TenantConstraint
status: In Progress
assignee: []
created_date: '2026-10-05 12:14'
updated_date: '2026-10-18 17:45'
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
- [ ] #1 Una lectura con @TenantConstraint rechaza o acota por tenant una relación dentro de where, en relations y en una ruta de order, con test que falla si se quita la protección
- [ ] #2 Las lecturas estándar de partner-contact no permiten el oráculo legalEntity -> businessPartners -> partnerPaymentMethods, con e2e
- [ ] #3 Existe una decisión escrita sobre si la lista permitida local de supplier-document (T-175) se retira o se conserva
- [ ] #4 Las pantallas de administración que hoy usan relations u order con punto siguen funcionando
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
