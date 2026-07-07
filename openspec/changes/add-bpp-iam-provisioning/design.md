## Context

El BC `business-partner-portal` (BPP) ya tiene sus 9 CRUD generados y operativos
(change base `add-business-partner-portal-bc`). Falta la lógica custom de
identidad IAM: cada `business-partner` necesita un `IamTenant` hijo que lo aísle,
y cada `partner-contact` con acceso (`isUser = true`) necesita `IamAccount` +
`IamUser` bajo ese tenant.

Existe un precedente directo en el BC `hub`: `HubCreateAppHandler` y
`HubDeleteAppByIdHandler` inyectan `DRIZZLE_CONNECTION`, abren una transacción
Drizzle real y propagan el handle vía `HandlerMeta.repositoryOptions.transaction`
a cada escritura (servicio generado + ports cross-BC). El cruce hacia otros BC lo
hacen por ports/adapters en `@bridges/` (`IIamBoundedContextWriter`,
`IIamPermissionWriter`, `IOAuthApplicationProvisioner`). Reglas `BR-HUB-APP-014`
(provisión atómica), `BR-HUB-APP-015` (deprovisión atómica), `BR-HUB-APP-008`
(asimetría deliberada de borrado).

Estado actual relevante (verificado en código):

- **IAM tenant** (`@app/iam/tenant`): `IamCreateTenantHandler`,
  `IamUpdateTenantByIdHandler`, `IamDeleteTenantByIdHandler` — generados, sin
  transacción ni ports. `IamCreateTenantInput` tiene `parentId?`, `name`, `code?`.
- **IAM cuenta+usuario**: `IamCreateAccountHandler` (`@app/iam/account`) ya crea
  cuenta y (si `type = USER` con `user` embebido) usuario, computando los campos
  derivados obligatorios `dPermissions` (desde `roleIds`), `dTenants` (desde
  `tenantIds`) y `dApplicationCodes` (vía `IIamClientReader`). **Hoy NO es
  transaccional** (correlaciona por `operationId`, no por tx). `IamUser.accountId`
  referencia `IamAccount` **sin `onDelete: cascade`** → el borrado debe ser
  leaf-first (usuario antes que cuenta).
- **`@bridges/iam/`**: existen ports de `bounded-context`, `permission`, `client`.
  `account`/`user` solo tienen adapters de LECTURA (`ACCOUNT_LOADER`,
  `CREDENTIAL_VERIFIER`, definidos en `@aurora/modules`). **No existe port de
  escritura/provisión de cuenta ni writer de tenant** → hay que crearlos.
- **Field-schemas BPP**: `business-partner.tenantId` es FK **requerida** sin
  semántica de auto-creación. `partner-contact` tiene `tenantId`,
  `businessPartnerId`, `email`, `isPrincipal`, `isUser` y `accountId` (**nullable**,
  slot reservado para la cuenta provisionada).

## Goals / Non-Goals

**Goals:**

- Provisionar/sincronizar/deprovisionar identidad IAM de forma **atómica** con la
  operación BPP que la dispara (una sola transacción; rollback total si algo
  falla).
- Mantener el cruce BPP↔IAM en `@bridges/iam/` (HR-BRIDGES-001), con tipos
  canónicos de `@api/graphql` (HR-ACL-001).
- Handlers generados delgados: la orquestación vive en un servicio dedicado del
  BC (opción B), invocado desde un hook fino en `main()`.

**Non-Goals:**

- No se toca el flujo documental de `supplier-document` (follow-up 2).
- No se implementa `partner-address` (fase 2, bloqueada por BC `common`).
- No se modifica el mecanismo de emisión de token ni el recálculo de
  `dPermissions` (`BR-IAM-ACCOUNT-001` intacta).
- No se generaliza a un motor de aprovisionamiento reutilizable cross-BC más allá
  de los ports mínimos que exige el cruce (HR-MODES-001).

## Decisions

### D1 — Transacción única inyectando `DRIZZLE_CONNECTION` en los 6 handlers

Los handlers `create/update/delete` de `business-partner` y `partner-contact`
inyectan `@Inject(DRIZZLE_CONNECTION)`, abren `db.transaction(async (t) => …)` y
propagan `repositoryOptions.transaction: t` en un `HandlerMeta` derivado, igual
que HUB. Todas las escrituras (servicio generado del propio agregado + ports IAM)
reciben ese `HandlerMeta`, por lo que comparten transacción.

_Alternativa descartada:_ confiar en el repositorio del servicio generado. No da
control de transacción multi-escritura cross-BC; el fallo del IAM dejaría el
partner comiteado (viola la atomicidad exigida por las specs).

### D2 — Orquestación en un servicio dedicado (opción B), no en el handler

Un `BusinessPartnerPortalIamProvisioningService` (en
`@app/business-partner-portal/…`) concentra la lógica: calcular el `name` del
tenant, resolver key-values, decidir provisión/sincronización/borrado, ordenar las
escrituras. El hook en cada `main()` es una llamada fina (`await
this.provisioning.onXxx(payload, txMeta)`), no lógica embebida. Mantiene los
handlers legibles y la lógica testeable en aislamiento.

_Alternativa descartada:_ inline en cada handler (opción A). Duplica lógica entre
6 handlers y complica el test.

### D3 — Nuevos ports cross-BC en `@bridges/iam/` (HR-BRIDGES-001 COMPLY)

Se crean, espejando la forma de `IIamBoundedContextWriter` y el precedente del
seeder (`@bridges/tools/key-value/`):

- `@bridges/iam/tenant/ports/` → `IIamTenantWriter` (`create` / `update`
  con `{ name, code, isActive }` / `deleteById`) + token `IAM_TENANT_WRITER`. Adapter en
  `@bridges/iam/tenant/adapters/` que delega en `IamCreateTenantHandler` /
  `IamUpdateTenantByIdHandler` / `IamDeleteTenantByIdHandler`, threadeando
  `repositoryOptions`.
- `@bridges/iam/account/ports/` → `IIamAccountProvisioner`
  (`provision(contact, credentials, options)` / `deprovision(accountId, options)`)
  + token `IAM_ACCOUNT_PROVISIONER`. Adapter que delega en `IamCreateAccountHandler`
  (cuenta+usuario en un paso, con los derivados ya computados) y, en deprovisión,
  ordena **usuario antes que cuenta** (FK sin cascade). Registro por bridge en
  `@bridges/providers/*.bridge.ts` (`useExisting`), providers en
  `BridgesModule.providers`, tokens en `BridgesModule.exports` (HR-BARRELS-002:
  el barrel de módulo expone contratos; adapters por sub-barrel).

Los adapters usan los DTOs canónicos `IamCreateTenantInput` / `IamCreateAccountInput`
de `@api/graphql` sin doble cast (HR-ACL-001 COMPLY).

_Alternativa descartada:_ importar `@app/iam/*` desde `@app/business-partner-portal`
(app→app). Viola HR-BRIDGES-001 (blocking).

### D4 — El `IamTenant` se captura con un grupo `tenant` anidado (sin columna `name` en el partner)

`business-partner` NO tiene columna `name` (confirmado en legacy y catalyst): el
"nombre de la empresa" vive en su `IamTenant`. Se captura con un **grupo `tenant`
anidado** en el formulario/payload de create/update — `{ id, name, code,
isActive }` — exactamente como el form legacy. Como catalyst genera inputs planos
desde columnas (no soporta campos virtuales), transportar ese sub-objeto exige un
**input custom** de create/update que extiende el generado con `tenant`.

- En **create**: el `tenant.id` lo genera el frontend (como en legacy). El
  servicio crea el `IamTenant` con `{ id: tenant.id, parentId =
  BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID, name: tenant.name, code: tenant.code,
  isActive: tenant.isActive }` y **fija `payload.tenantId = tenant.id` antes de
  persistir el partner** — todo en la misma transacción.
- En **update**: se sincroniza el `IamTenant` (`name`/`code`/`isActive`) desde el
  grupo `tenant` del payload.

Los identificativos del partner (`tin`, `externalId`, `email`, `type`, `website`,
`phone…`) siguen en `business-partner`. Implementa la nueva regla de provisión
atómica de `business-partner`.

_Nota:_ esto también resuelve el `displayField` roto del base change (defaulteaba
a `name`, inexistente): el label del partner se lee de su `tenant.name` vía la
relación.

### D5 — Cuenta+usuario del contacto vía `IamCreateAccountHandler`

El provisioner de cuenta delega en `IamCreateAccountHandler` (no en servicios
sueltos) porque ese handler ya computa los obligatorios `dPermissions`,
`dTenants`, `dApplicationCodes` y crea el `IamUser` embebido. Entradas:
`roleIds = [BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID]`,
`clientId = BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID`,
`tenantIds = [tenant del partner]`, `username/email` del contacto,
credenciales del grupo del formulario. El **nombre de la persona** del `IamUser`
sale del contacto: `IamUser.name ← partner-contact.firstName`,
`IamUser.surname ← partner-contact.lastName`. Tras provisionar, se fija
`partner-contact.accountId` al id de la cuenta (slot reservado). Implementa la
nueva regla de ciclo de vida gobernada por `isUser`.

_Distinción de nombres:_ el `IamTenant.name` es el nombre de la **empresa** (grupo
`tenant` anidado, D4); el `IamUser.name/surname` es el de la **persona** (contacto).
Son cosas distintas y de fuentes distintas.

### D6 — Ciclo de vida por diff de `isUser` (create/update/delete)

- **create contacto**: `isUser = true` → provisiona; `false` → nada.
- **update contacto**: comparar `isUser` previo (vía `accountId` presente) vs
  nuevo: `false→true` provisiona, `true→false` deprovisiona, `true→true`
  sincroniza (sin duplicar).
- **delete contacto**: si tenía cuenta (`accountId`), deprovisiona (usuario→cuenta).
- **delete business-partner**: deprovisiona las cuentas de sus contactos, luego
  borra el tenant hijo, luego el partner — orden leaf-first para respetar las FK.
  Asimetría deliberada respecto al legacy (dejaba el tenant huérfano); implementa
  la nueva regla de deprovisión atómica; análoga a `BR-HUB-APP-008`.

### D7 — Unicidad de `isPrincipal`: rechazo determinista

Al intentar marcar un segundo `partner-contact` de un mismo partner como
`isPrincipal = true`, la operación se **rechaza** con un error de dominio
(traducible), en lugar de desmarcar silenciosamente al anterior. Elegido por ser
determinista y auditable (sin mutación silenciosa de otra fila). Implementa la
nueva regla de unicidad de contacto principal.

_Alternativa considerada:_ reemplazo (desmarcar al anterior). Descartada por
mutar estado no solicitado en la misma operación.

### D8 — Estrategia de test (TDD activo, tier Complex)

Runner: `pnpm --filter aurora-back test`, scope al paquete/fichero bajo prueba.

- **Unit del provisioning service**: mockear `IIamTenantWriter` e
  `IIamAccountProvisioner`; probar cada rama de D6 (provision/sync/deprovision,
  cascada de borrado, unicidad de `isPrincipal`) verificando llamadas y orden.
- **Unit de los adapters**: espejo del `tools-key-value-seeder.adapter.spec.ts`
  (forward de input + threading de `repositoryOptions`).
- **Handlers `@Auth`-decorados**: NO se unit-testean directamente (limitación
  ts-jest/ESM ya documentada: el módulo auth arrastra ESM sin transformar). Se
  cubren por code-review + smoke/e2e en
  `backend/test/acceptance/business-partner-portal/`.

Test-first: cada rama del servicio se escribe en rojo antes de la implementación.

## Risks / Trade-offs

- **FK `IamUser.accountId` sin cascade** → si se borra la cuenta antes que el
  usuario, viola la FK. _Mitigación:_ el `deprovision` del port ordena
  usuario→cuenta (leaf-first), como HUB.
- **Guard de escalada de permisos en `IamCreateAccountHandler`** (compara contra
  `dPermissions.all` del llamante) → la provisión corre en el contexto del handler
  BPP; si ese contexto no tiene permisos suficientes, el guard puede bloquear.
  _Mitigación:_ verificar en apply el contexto con que se invoca el provisioner y,
  si procede, ejecutarlo con el `HandlerMeta` adecuado; cubrir con e2e.
- **Key-values en `null`** (los valores reales los fija el entorno) → la provisión
  falla si `PARENT_TENANT_ID` / `CONTACT_ROLE_ID` / `OAUTH_CLIENT_ID` no están
  seteados. _Mitigación:_ fallar rápido con error claro; documentar el
  prerrequisito de entorno.
- **Regeneración CLI de los 6 handlers** pisaría los hooks → `.origin` reconcilia
  (HR-CODEGEN-001); los hooks van envueltos en `#region customizations`.
- **Superficie de seguridad** (creación de cuentas y credenciales) → exige
  `/security-review` antes del gate final `judgment-day`.

## Migration Plan

1. Autorar ports+adapters+bridges IAM (tenant writer, account provisioner) con sus
   specs — sin tocar todavía los handlers BPP.
2. Autorar el `BusinessPartnerPortalIamProvisioningService` con tests en rojo→verde.
3. Insertar los hooks transaccionales en los 6 handlers BPP.
4. Frontend: toggle `isUser` + grupo de credenciales condicional en el form de
   `partner-contact`.
5. Fijar los 3 key-values por entorno (fuera de código).

_Rollback:_ el cambio es aditivo; revertir los commits restaura los handlers
generados a su forma pristina (o el próximo `catalyst generate` los reconcilia).

## Resolved Questions

- **Origen de las credenciales iniciales del `IamUser`** (RESUELTO por el
  usuario). `IamUser.password` es `type:password`, **requerida (not null)**, y
  NO existe flujo de invitación/reset por email en el backend. Decisión: **BPP
  crea la cuenta+usuario y la password la introduce el admin en el grupo de
  credenciales del formulario de `partner-contact`**; viaja al provisioner
  dentro del `user` embebido de `IamCreateAccountInput` y **NO se persiste** como
  campo de `partner-contact` (que no tiene columna password). El ciclo de vida de
  `isUser` es crear/borrar la cuenta (no enlazar una preexistente). Esto confirma
  D5/D6.

## Open Questions

- **Contexto de permisos** con que se invoca `IamCreateAccountHandler` respecto a
  su guard de escalada (ver Risks). A investigar en apply; no bloquea el diseño.
