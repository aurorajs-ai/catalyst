---
id: T-65
title: Migrar los decoradores multitenant del legacy y emitirlos desde el generador
status: Done
assignee: []
created_date: '2026-09-12 11:23'
updated_date: '2026-09-14 11:40'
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
ordinal: 87500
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
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los decoradores TenantConstraint y TenantPolicy (y AccountConstraint/AccountPolicy si el explore decide migrarlos) compilan en Catalyst y tienen tests unitarios propios que fallan si dejan de inyectar el filtro
- [x] #2 La rama hasTenant del generador importa los decoradores desde su ruta real y una regeneración de un agregado con hasTenant: true emite resolvers y controllers que compilan
- [x] #3 La lista de agregados que activan hasTenant queda medida y escrita, con la columna de tenant de cada uno
- [x] #4 catalyst-nestjs-primitives SKILL.md, query-statement.md y el escenario tenant-aware del spec del generador describen lo migrado, sin citar nada que no exista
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
El criterio de aceptación 3 original (un test e2e o de handler demuestra que, con hasTenant activo, un caller con dTenants de otro tenant no lee ni escribe la fila, y que el constraint del cliente no puede anular el filtro) pasa a T-82, criterio 4.

Se cumplió y se retiró. El test backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts pasó 14/14 con partner-contact activado, y su sensibilidad se midió quitando la guarda: 2 casos fallan. Vive en el commit b2c6bc081 de task/T-65.

Motivo de la retirada, medido con pnpm db:query: 0 de 3 cuentas con businessPartnerPortal.partnerContact.create tenían el tenant hijo de alguno de los 2 business partners. dTenants solo se escribe al crear o actualizar la cuenta; el recálculo al emitir token cubre dPermissions y no dTenants; hasAddChildTenants no se persiste.

Evidencia de los criterios de aceptación (rama task/T-65):

1. Decoradores y tests propios: packages/core-back/src/domain/decorators/tenant-constraint.decorator.spec.ts y tenant-policy.decorator.spec.ts. pnpm --filter core-back test: 59 suites, 942 tests en verde. Sensibilidad medida por mutación: reintroducir el lodash.merge del legacy hace fallar el caso de la disyunción; quitar la rama requireProperty hace fallar 1 caso.

2. Ruta real del generador: las plantillas importan de @aurorajs.dev/core-back. Grep sobre packages/cli/src/templates: 0 coincidencias de @api/iam/shared y 0 de IamAccountResponse. pnpm cli:test: 2677 en verde, con aserción del especificador emitido. Una regeneración de partner-contact con hasTenant: true compiló: tsc --noEmit --listFiles procesó 58 ficheros del módulo con 0 errores (historial, commit b2c6bc081).

3. Inventario medido: sección Tenant scoping de backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md. Ningún módulo generado corre con hasTenant: true; message/inbox y message/message lo declaran pero no están generados; cinco agregados tienen columna de tenant con hasTenant: false, partner-contact incluido.

4. Documentos: catalyst-nestjs-primitives SKILL.md (tabla catalyst-authored, 5 filas, rutas verificadas en disco), query-statement.md en sus dos copias idénticas vía packager, y el delta spec de backend-module-generator. openspec validate --strict: válido.

Definición de hecho: tests acotados en verde; Prettier sobre los ficheros de la rama dentro de PRETTIER_WORKSPACES en verde (packages/cli no es workspace de Prettier) y hr:lint-barrels sin violaciones blocking.

Puertas pasadas: conformidad en contexto fresco, /security-review (3 vulnerabilidades cerradas), judgment-day en dos rondas con escalada resuelta por decisión humana.

PR abierta a main: https://github.com/avvale/aurora-catalyst/pull/192

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #192
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 11:40
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Migra `@TenantConstraint` y `@TenantPolicy` del legacy a `packages/core-back` y hace que el generador los emita con argumentos medidos desde el esquema del agregado. No activa el aislamiento en ningún módulo: se activó en `business-partner-portal/partner-contact`, se midió y se retiró.

No es un puerto literal. Cada cambio respecto al legacy corrige un defecto medido: la cuenta se localiza por índice explícito en vez de por el nombre de una clase inexistente aquí; el constraint se construye como objeto nuevo combinado con `and`, porque `lodash.merge` fusiona arrays por índice y dejaba sin filtrar todos los operandos de un `or` del cliente salvo el primero; `nullable` solo ensancha lecturas, ya que en update y delete el constraint es el `WHERE` literal de la escritura; se rechaza el array de tenants vacío, que `Arr.contained` daba por contenido en todo; y los updates llevan las dos guardas, porque validar el tenant enviado no protege la fila que se toca.

El generador importa de `@aurorajs.dev/core-back` en sus 32 plantillas, resuelve la columna de tenant por nombre exacto, y aborta la generación si un módulo con `hasTenant: true` no tiene columna, no tiene `hasOAuth`, o no excluye `getRaw` y `upsert` (operaciones sin argumento `constraint` donde alojar el filtro). Los tests afirman ahora el especificador emitido, que es la aserción que faltaba y por la que el defecto original llegó hasta aquí.

La activación se retiró por medición: 0 de 3 cuentas con permiso de crear contactos tenían en `dTenants` el tenant hijo de alguno de los 2 business partners, así que nadie podía listar, crear ni editar contactos. `dTenants` solo se escribe al crear o actualizar la cuenta, el recálculo al emitir token cubre `dPermissions` y no `dTenants`, y `hasAddChildTenants` no se persiste. `partner-contact` queda idéntico byte a byte a `main`. T-82 recoge el recálculo, la reactivación, la guarda de provisión y el criterio de aceptación 3 original, cuyo test pasó 14/14 con el módulo activo en el commit `b2c6bc081`.

Verificación: `pnpm --filter core-back test` 59 suites y 942 tests; `pnpm cli:test` 2677 tests; aceptación de `business-partner-portal` 27 tests; `openspec validate --strict` válido. La sensibilidad se midió por mutación, no se supuso.

Puertas: conformidad contra el spec en contexto fresco (6 hallazgos, entre ellos una escritura cruzada en update), `/security-review` (3 vulnerabilidades, dos bloqueantes), y `judgment-day` en dos rondas con jueces a ciegas, que escaló por la premisa de `dTenants` y se resolvió por decisión humana.

PR: https://github.com/avvale/aurora-catalyst/pull/192 (merge `7c3de42b`).
<!-- SECTION:FINAL_SUMMARY:END -->
