---
id: T-26
title: >-
  Medir el alcance de constraint cliente-suministrado y su efecto sobre el
  aislamiento por tenant
status: Done
assignee: []
created_date: '2026-09-09 13:18'
updated_date: '2026-09-12 11:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:security'
  - 'risk:tenant-isolation'
milestone: m-2
dependencies: []
references:
  - T-18
  - 'https://github.com/avvale/aurora-catalyst/pull/119'
priority: high
type: spike
ordinal: 48500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
SPIKE. El entregable es una MEDICION ESCRITA con recomendacion, no codigo de produccion.

## El hecho, ya verificado

Las operaciones de cuenta reciben dos filtros. `queryStatement` es lo que pide el cliente.
`constraint` es, POR CONTRATO DEL PROYECTO, lo que impone el servidor: aislamiento por tenant y
filtro de permisos (`backend/.claude/skills/catalyst-field-schema/references/query-statement.md`,
"server-side scope (tenant isolation, permission filter)").

Pero `constraint` NO es ambito de servidor aqui. Llega del cliente:

- `backend/src/@api/iam/account/resolvers/iam-update-accounts.resolver.ts:20` — `@Args('constraint')`
- el controller REST lo toma del body igual
- lo mismo en los resolvers de get y paginate

Y se funde ENCIMA del queryStatement:
`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:214`

    const merged: QueryStatement = merge({}, query, constraintDsl);   // lodash: gana la ULTIMA fuente

## Por que importa

Dos consecuencias, y la segunda es la grave.

1. Es lo que hizo alcanzable el bypass de T-18. Una guarda que leia filas para decidir si rechazaba
   una escritura masiva era esquivable enviando `constraint: { limit: 0 }`, que pisaba el limite que
   la propia guarda se ponia. Esa via concreta quedo cerrada en T-18 (decidir con `count`, que
   compila solo WHERE), pero la puerta sigue abierta para cualquier guarda que se escriba manana.
2. HOY NO HAY AISLAMIENTO POR TENANT EN LAS CUENTAS. Lo unico que separa un tenant de otro son los
   permisos planos `iam.account.*`. No aparece `@TenantPolicy` ni `@TenantConstraint` en ninguna
   parte de `backend/src/@api/iam/account/`.

Ambos revisores de T-18, trabajando por separado y sin verse, señalaron esto como causa raiz y lo
declararon fuera del alcance de aquella tarea.

## Por que un spike y no un arreglo directo

El arreglo depende de cuanta superficie afecte, y eso no se sabe todavia. Si solo es `iam`, es un
cambio acotado. Si `constraint` viene del cliente en TODOS los contextos, es un cambio transversal
del contrato de transporte, y entonces es Complejo y va por SDD. Medir primero evita elegir el
tamano equivocado del arreglo.

NO implementar la correccion en esta tarea. Medir, escribir, recomendar, y parar.

Test command: pnpm --filter aurora-back test --testPathPatterns src/@api/iam/account

Files to touch:
- backend/src/@api/iam/account/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Esta escrito en cuantos bounded contexts llega `constraint` desde el cliente, enumerados con file:line, y en cuantos es realmente ambito de servidor
- [x] #2 Esta escrito si existe hoy algun mecanismo de aislamiento por tenant activo sobre cuentas, y con que evidencia se afirma
- [x] #3 Esta escrito el impacto: que puede leer o escribir un titular de `iam.account.*` fuera de su tenant, con un escenario concreto
- [x] #4 Hay una recomendacion con tamano estimado (acotado a iam / transversal) y el tier que le corresponderia
- [x] #5 Queda dicho explicitamente si el arreglo debe ir por SDD o por via directa, con la razon
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
MEDICION T-26 (2026-09-12, spike, sin codigo)

AC1 — Donde llega `constraint` desde el cliente
- 529 de 663 resolvers GraphQL (`@Args('constraint')`) y 530 de 668 controllers REST (`@Body('constraint')`) bajo backend/src/@api/**. Los 12 BC generados: biller 104, iam 88, production-planning 76, business-partner-portal 67, tools 58, o-auth 47, reporting 25, sap-integration 24, common 15, hub 13, partner 8, northwind 4. Ejemplos: backend/src/@api/iam/account/resolvers/iam-get-accounts.resolver.ts:16-19, iam-update-account-by-id.resolver.ts:19-25, backend/src/@api/biller/billing-period/controllers/biller-find-billing-period.controller.ts:22-24.
- Lo emite el generador: 27 plantillas .eta (25 en packages/cli/src/templates/codegen/backend/@api/** y 2 en additional-@api/**). 529 ocurrencias de `constraint: QueryStatementInput` en el SDL. 116 ficheros del frontend lo usan, incluida la capa generica de fetchers.
- Ambito de servidor real: CERO instancias. Los 134 resolvers sin `constraint` son creates y additionalApis de objetivo unico, nunca un endurecimiento.
- El contrato escrito dice lo contrario: backend/.claude/skills/catalyst-field-schema/references/query-statement.md ("server-side scope"), backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md:96-97 (lista @TenantPolicy/@TenantConstraint como primitivas upstream) y openspec/specs/backend-module-generator/spec.md:237-254 (escenario tenant-aware que asume @TenantConstraint). Ninguno de los dos decoradores existe en @aurorajs.dev/core-back 2.3.0 (packages/core-back/src/domain/decorators/index.ts exporta solo Auditing, ContentLanguage, CurrentAccount, EmitEvent, GqlHeaders, GqlRequest, Permissions, Timezone).

AC2 — Aislamiento por tenant activo sobre cuentas: NINGUNO
- blueprint/iam/account.aurora.yaml:7 declara hasTenant: false. La rama hasTenant del generador (plantilla ...get-__module_names__.resolver.ts.eta:19-25,40-42) importa TenantConstraint de @api/iam/shared, directorio inexistente; solo message/inbox y message/message declaran hasTenant: true, y ese BC no existe en backend.
- backend/src/@app/iam/account/application/paginate-with-tenant-constraint/...handler.ts:1-18 es un stub TODO que devuelve []; su resolver es identico a iam-get-accounts (constraint del cliente, sin @CurrentAccount).
- dTenants (field-schema :87-91) es readonly: bloquea escribirlo, no filtra nada. El guard de masked-properties solo cubre secret/password. hubSanitizeEagerLoads es otro mecanismo (BR-HUB-APP-003). El unico scoping por tenant real del backend es el del report-engine (BR-REPORT-001, report-tenant.scoper.ts:34), un builder de SQL de cubos no aplicable a CRUD.

AC3 — Impacto, con escenarios
- Lectura, con solo iam.account.get: `query { iamGetAccounts(query: {}) { id email username dTenants dPermissions tenants { id } roles { id } } }` devuelve TODAS las cuentas de TODOS los tenants. Camino: AuthorizationPermissionsGuard (authorization-permissions.guard.ts:10-18) solo comprueba la interseccion de permisos planos; el repositorio funde query y constraint vacios (drizzle.criteria.ts:214). @Format enmascara solo user.password; email, dTenants, dPermissions, tenants y roles viajan integros.
- Escritura, con solo iam.account.update: `mutation { iamUpdateAccountById(payload: { id: "<cuenta de otro tenant>", isActive: false }, constraint: {}) { id } }`. El handler (iam-update-account-by-id.handler.ts:52-64) localiza por id sin filtro de tenant; updateById (drizzle-catalyst.repository.ts:493-545) compone where { id } + constraint del cliente. Ningun tenant interviene.
- Orden de fusion (drizzle.criteria.ts:214-221): un `where` de cliente se combina con AND con un `where` de servidor, asi que un constraint del cliente NO puede anular un filtro de servidor; solo limit/offset/order/relations ganan por ultimo-source. La proteccion es irrelevante hoy porque no existe ningun filtro de servidor que proteger. La via de T-18 (guardas que leen con ventana) sigue cerrada por el patron count-only-where.

AC4 — Recomendacion y tamano
- El problema NO es que `constraint` venga del cliente: es el contrato de transporte de todo el generador (12 BC, 27 plantillas, 116 ficheros del frontend) y el where se combina con AND. Quitarlo seria transversal y no arreglaria nada. Lo que falta es un filtro de SERVIDOR por tenant, que hoy no existe en ningun sitio.
- Dos piezas de distinto tamano:
  (a) Documentacion que miente: query-statement.md, catalyst-nestjs-primitives SKILL.md (decoradores inexistentes) y el escenario tenant-aware de backend-module-generator/spec.md. Minor, 3 ficheros, via directa, sin tarea.
  (b) Aislamiento por tenant en CRUD: nueva primitiva en core-back (constraint de servidor derivado de currentAccount.dTenants, combinado con AND por la fusion existente), reparar la rama hasTenant del generador, y activar hasTenant por agregado con columna de tenant (por medir). Complex, transversal (core-back + packages/cli + YAML), modo framework, no despachable (core-back y packages/cli estan en la lista dura).
- Decision previa que no es tecnica: si el producto es multi-tenant hoy, (b) es una brecha de seguridad abierta en los 12 BC y va la primera. Si no lo es, los permisos iam.account.* deben tratarse como de administrador global y (b) se planifica sin urgencia.

AC5 — Via
- (a) directa. (b) SDD obligatorio: es una primitiva nueva del framework y un cambio del contrato de generacion (Architectural Artifact Gate: consentimiento explicito antes de crearla).

CORRECCION 2026-09-12 (dato del dueño): los decoradores multitenant EXISTEN en el proyecto legacy, pendientes de migrar. Medido en /Users/carlos/Projects/aurora/aurora-back/src/@api/iam/shared/decorators/: tenant-constraint.decorator.ts (63 lineas; inyecta { where: { tenantIds: { overlap: account.dTenants } } } en el argumento constraint, indice 2, o un OR por tenant si la columna no es array; exige @CurrentAccount()), tenant-policy.decorator.ts, account-constraint.decorator.ts, account-policy.decorator.ts. 29 resolvers del legacy usan @TenantConstraint(). Es la misma ruta @api/iam/shared que la rama hasTenant del generador ya importa. La pieza (b) pasa de primitiva nueva a MIGRACION del legacy; la pieza (a) no es documentacion falsa sino adelantada: se corrige dentro de la misma tarea de migracion. Tarea de seguimiento creada con esta medicion como evidencia.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Spike sin código. Medido: constraint llega del cliente en 529 resolvers y 530 controllers de los 12 BC, lo emiten 27 plantillas del generador y lo usan 116 ficheros del frontend; el where de cliente se combina con AND, así que no puede anular un filtro de servidor. Lo que no existe es ningún filtro de servidor por tenant: @TenantConstraint/@TenantPolicy no están en core-back 2.3.0, hasTenant es false en account y el handler paginate-with-tenant-constraint es un stub. Impacto: iam.account.get lee todas las cuentas de todos los tenants; iam.account.update escribe cualquier cuenta por id. Recomendación: (a) corregir 3 documentos que afirman lo contrario, Minor directo; (b) aislamiento por tenant en CRUD como primitiva nueva de core-back + rama hasTenant del generador, Complex, SDD, modo framework, condicionado a si el producto es multi-tenant hoy. DoD 1, 2 y 4 no aplican: sin diff ni PR.
<!-- SECTION:FINAL_SUMMARY:END -->
