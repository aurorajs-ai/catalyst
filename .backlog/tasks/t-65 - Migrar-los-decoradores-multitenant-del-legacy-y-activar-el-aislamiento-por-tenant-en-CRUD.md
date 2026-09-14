---
id: T-65
title: Migrar los decoradores multitenant del legacy y emitirlos desde el generador
status: In Progress
assignee: []
created_date: '2026-09-12 11:23'
updated_date: '2026-09-14 11:12'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
  - 'kind:security'
  - 'risk:tenant-isolation'
milestone: m-2
dependencies: []
references:
  - T-26
  - /Users/carlos/Projects/aurora/aurora-back/src/@api/iam/shared/decorators/
priority: medium
type: feature
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ninguna operación CRUD generada aísla por tenant. Un titular de iam.account.get lee todas las cuentas de todos los tenants y uno de iam.account.update escribe cualquier cuenta por id. El generador ya emite @TenantConstraint() + @CurrentAccount() cuando hasTenant: true, pero importa el decorador de @api/iam/shared, que no existe aquí.
Evidencia: spike T-26 (notas): 529 resolvers y 530 controllers reciben constraint del cliente sin ningún filtro de servidor; @TenantConstraint/@TenantPolicy no están en core-back 2.3.0. Los decoradores viven en el legacy, /Users/carlos/Projects/aurora/aurora-back/src/@api/iam/shared/decorators/ (tenant-constraint inyecta where.tenantIds overlap account.dTenants en el argumento constraint; la fusión de drizzle.criteria.ts:214-221 lo combina con AND, así que el cliente no puede anularlo).
Hecho cuando: TenantConstraint y TenantPolicy están migrados a Catalyst y la rama hasTenant del generador los emite desde su ruta real con argumentos medidos. La activación en un agregado real se hace en T-82.

Alcance decidido en el explore: los decoradores viven en packages/core-back; se migran solo TenantConstraint y TenantPolicy (AccountConstraint/AccountPolicy filtran por account.id y ninguna plantilla los emite). La activación en partner-contact se probó y se retiró: dTenants no se recalcula al emitir token, y ningún administrador veía los tenants hijos de los business partners. Ver T-82.

No despachable: toca packages/core-back o packages/cli, ambos en la lista dura. Sesión interactiva, modo framework, SDD.

Test command: pnpm --filter core-back test

Files to touch:
- packages/core-back/src/domain/decorators/
- packages/cli/src/templates/codegen/backend/@api/
- backend/src/@api/iam/shared/
- cliter/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los decoradores TenantConstraint y TenantPolicy (y AccountConstraint/AccountPolicy si el explore decide migrarlos) compilan en Catalyst y tienen tests unitarios propios que fallan si dejan de inyectar el filtro
- [ ] #2 La rama hasTenant del generador importa los decoradores desde su ruta real y una regeneración de un agregado con hasTenant: true emite resolvers y controllers que compilan
- [ ] #3 La lista de agregados que activan hasTenant queda medida y escrita, con la columna de tenant de cada uno
- [ ] #4 catalyst-nestjs-primitives SKILL.md, query-statement.md y el escenario tenant-aware del spec del generador describen lo migrado, sin citar nada que no exista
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
El criterio de aceptación 3 original (un test e2e o de handler demuestra que, con hasTenant activo, un caller con dTenants de otro tenant no lee ni escribe la fila, y que el constraint del cliente no puede anular el filtro) pasa a T-82, criterio 4.

Se cumplió y se retiró. El test backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts pasó 14/14 con partner-contact activado, y su sensibilidad se midió quitando la guarda: 2 casos fallan. Vive en el commit b2c6bc081 de task/T-65.

Motivo de la retirada, medido con pnpm db:query: 0 de 3 cuentas con businessPartnerPortal.partnerContact.create tenían el tenant hijo de alguno de los 2 business partners. dTenants solo se escribe al crear o actualizar la cuenta; el recálculo al emitir token cubre dPermissions y no dTenants; hasAddChildTenants no se persiste.
<!-- SECTION:NOTES:END -->
