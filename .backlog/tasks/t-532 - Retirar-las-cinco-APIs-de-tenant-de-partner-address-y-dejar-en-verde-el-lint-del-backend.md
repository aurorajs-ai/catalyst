---
id: T-532
title: >-
  Retirar las cinco APIs de tenant de partner-address y dejar en verde el lint
  del backend
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-26T17:44:08Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-partner-portal
milestone: m-14
dependencies: []
references:
  - T-175
  - T-171
priority: medium
type: chore
ordinal: 404001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: partner-address publica cinco APIs de tenant (paginate, find-by-id, create, update-by-id, delete-by-id) sin implementar. Las tres mutaciones responden `true` y no guardan ni borran nada. Además, `pnpm back:lint` sale con código 1, así que un error nuevo queda enterrado.
Evidencia: `pnpm back:lint` da 17 errores `no-unused-vars` (medido el 2026-12-26). Quince están en los cinco handlers `*-partner-address-tenant.handler.ts`. Dos son variables sobrantes en tests: `db` y `none`. Ninguna pantalla, test ni tarea abierta usa las cinco APIs. T-175 retiró las cinco iguales de partner-contact.
Hecho cuando: las cinco APIs no existen en el YAML, el backend ni el frontend, y `pnpm back:lint` sale con código 0.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- blueprint/business-partner-portal/partner-address.module.yaml
- blueprint/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/partner-address/
- backend/src/@api/business-partner-portal/partner-address/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts
- frontend/src/app/aurora.types.ts
- frontend/src/app/aurora.operations.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-address/data-access/partner-address.graphql.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las cinco APIs de tenant de partner-address no existen en el YAML, en el esquema GraphQL, en los controladores REST ni en los documentos del frontend
- [ ] #2 Los endpoints estándar de partner-address y la pestaña de direcciones de la ficha del proveedor siguen igual
- [ ] #3 pnpm back:lint sale con código 0
- [ ] #4 CONTEXT.md de business-partner-portal deja de declarar la API de tenant de partner-address
- [ ] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
