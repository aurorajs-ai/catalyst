---
id: T-65
title: >-
  Migrar los decoradores multitenant del legacy y activar el aislamiento por
  tenant en CRUD
status: In Progress
assignee: []
created_date: '2026-09-12 11:23'
updated_date: '2026-09-13 20:59'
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
Evidencia: spike T-26 (notas): 529 resolvers y 530 controllers reciben constraint del cliente sin ningún filtro de servidor; @TenantConstraint/@TenantPolicy no están en core-back 2.3.0. Los cuatro decoradores viven en el legacy, /Users/carlos/Projects/aurora/aurora-back/src/@api/iam/shared/decorators/ (tenant-constraint inyecta where.tenantIds overlap account.dTenants en el argumento constraint; la fusión de drizzle.criteria.ts:214-221 lo combina con AND, así que el cliente no puede anularlo).
Hecho cuando: los cuatro decoradores están migrados a Catalyst, la rama hasTenant del generador los importa desde su ruta real, y al menos un agregado con columna de tenant (medir cuáles) los tiene activos con un test que demuestra que un caller de otro tenant no lee ni escribe la fila.

Decisiones abiertas para el explore: dónde viven los decoradores (core-back como primitiva, o @api/iam/shared como en el legacy, que es lo que la plantilla ya importa); si se migran los cuatro o solo tenant-constraint y tenant-policy; qué agregados activan hasTenant. Al cerrar, corregir la skill catalyst-nestjs-primitives (líneas 96-97), query-statement.md y el escenario tenant-aware de backend-module-generator/spec.md para que describan lo migrado.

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
- [ ] #3 Un test e2e o de handler demuestra que, con hasTenant activo, un caller con dTenants de otro tenant no lee ni escribe la fila, y que el constraint del cliente no puede anular el filtro
- [ ] #4 La lista de agregados que activan hasTenant queda medida y escrita, con la columna de tenant de cada uno
- [ ] #5 catalyst-nestjs-primitives SKILL.md, query-statement.md y el escenario tenant-aware del spec del generador describen lo migrado, sin citar nada que no exista
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
