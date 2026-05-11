# iam-account-create-orchestration Specification

## Purpose
TBD - created by archiving change add-iam-account-create-orchestration. Update Purpose after archive.
## Requirements
### Requirement: Validación de unicidad pre-INSERT con error localizado

`IamCreateAccountHandler` MUST validar la unicidad de `email`, `username` y `code` antes de invocar el service de creación. La validación MUST ejecutarse contra registros activos (no soft-deleted) y, en caso de conflicto, MUST lanzar `ConflictException` con un body que incluya `translation` y `placeholders` para que el frontend renderice un mensaje localizado.

#### Scenario: Email duplicado

- **WHEN** se invoca el handler con un payload cuyo `email` coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.translation === 'iam.error.uniqueEmail'` y `body.placeholders.email === payload.email`, sin invocar a `IamCreateAccountService.main`

#### Scenario: Username duplicado

- **WHEN** se invoca el handler con un payload cuyo `username` coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.translation === 'iam.error.uniqueUsername'` y `body.placeholders.username === payload.username`

#### Scenario: Code duplicado (si payload.code presente)

- **WHEN** se invoca el handler con un payload cuyo `code` (no nulo) coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.translation === 'iam.error.uniqueCode'` y `body.placeholders.code === payload.code`

#### Scenario: Code nulo no se valida

- **WHEN** se invoca el handler con `payload.code === null` o `payload.code === undefined`
- **THEN** la validación de unicidad de code se omite y la creación procede

### Requirement: Cómputo server-side de dApplicationCodes

`IamCreateAccountHandler` MUST sobrescribir `payload.dApplicationCodes` con un array derivado de las applications del cliente referenciado. El handler MUST obtener el cliente (incluyendo su relación `applications`) y mapear los códigos. Cualquier valor entrante en `payload.dApplicationCodes` MUST ignorarse.

#### Scenario: Cliente con tres applications

- **WHEN** se crea una cuenta con `clientId` apuntando a un cliente cuyas applications son `[{code:'A'},{code:'B'},{code:'C'}]`
- **THEN** el payload pasado al `IamCreateAccountService` contiene `dApplicationCodes: ['A', 'B', 'C']`, independientemente del valor entrante

#### Scenario: Cliente sin applications

- **WHEN** se crea una cuenta con `clientId` apuntando a un cliente sin applications
- **THEN** el payload pasado al service contiene `dApplicationCodes: []`

#### Scenario: Cliente inexistente

- **WHEN** se crea una cuenta con `clientId` que no corresponde a ningún cliente
- **THEN** se propaga la excepción del fetch (NotFoundException o equivalente) sin invocar al service de creación

### Requirement: Cómputo server-side de dPermissions

`IamCreateAccountHandler` MUST sobrescribir `payload.dPermissions` con la estructura derivada de los roles asignados. La estructura MUST tener forma `{ all: string[], [roleId]: string[] }` con `all` siendo la unión de los permisos de todos los roles, y cada `[roleId]` la lista de permisos de ese rol específico. Cualquier valor entrante en `payload.dPermissions` MUST ignorarse.

#### Scenario: Roles con permisos solapados

- **WHEN** se crea una cuenta con `roleIds: ['r1', 'r2']` donde `r1` tiene permisos `[p1, p2]` y `r2` tiene permisos `[p2, p3]`
- **THEN** el payload pasado al service contiene `dPermissions: { all: ['p1', 'p2', 'p3'], r1: ['p1', 'p2'], r2: ['p2', 'p3'] }`

#### Scenario: Sin roles asignados

- **WHEN** se crea una cuenta con `roleIds: []` o `roleIds: undefined`
- **THEN** el payload pasado al service contiene `dPermissions: { all: [] }`

### Requirement: Validación de no escalado de privilegios

`IamCreateAccountHandler` MUST recibir el `currentAccount` (la cuenta autenticada que ejecuta la mutación) como parámetro explícito. Si `currentAccount.dPermissions.all` NO contiene `IamPermissions.SUDO`, todos los permisos calculados para la nueva cuenta (`computed.all`) MUST estar contenidos en `currentAccount.dPermissions.all`. Si la condición no se cumple, MUST lanzarse `ConflictException` con `statusCode: 401` y `translation: 'iam.error.insufficientPermissions'`.

#### Scenario: Caller con SUDO puede asignar cualquier rol

- **WHEN** un caller con `dPermissions.all` que incluye `IamPermissions.SUDO` crea una cuenta con roles que tienen permisos no presentes en su propia cuenta
- **THEN** la validación pasa y la creación procede

#### Scenario: Caller sin SUDO con permisos suficientes

- **WHEN** un caller con `dPermissions.all === ['p1', 'p2', 'p3']` crea una cuenta cuyos roles otorgan `['p1', 'p2']`
- **THEN** la validación pasa y la creación procede

#### Scenario: Caller sin SUDO sin permisos suficientes

- **WHEN** un caller con `dPermissions.all === ['p1', 'p2']` crea una cuenta cuyos roles otorgan `['p1', 'p3']`
- **THEN** se lanza `ConflictException` con `statusCode: 401` y `body.translation === 'iam.error.insufficientPermissions'`

### Requirement: Expansión de tenants hijos

`IamCreateAccountHandler` MUST, cuando `payload.hasAddChildTenants === true`, expandir `payload.tenantIds` con todos los descendientes de cada tenant indicado en el árbol de tenants. La expansión MUST realizarse antes de invocar al service de creación. Cuando `hasAddChildTenants === false` o ausente, `tenantIds` MUST permanecer intacto.

#### Scenario: Expansión con descendientes

- **WHEN** se crea con `tenantIds: ['t1']`, `hasAddChildTenants: true`, y `t1` tiene descendientes `['t1.1', 't1.2']`
- **THEN** el payload pasado al service contiene `tenantIds: ['t1', 't1.1', 't1.2']` (orden no relevante; deduplicado)

#### Scenario: Sin expansión

- **WHEN** se crea con `tenantIds: ['t1']`, `hasAddChildTenants: false`
- **THEN** el payload pasado al service contiene `tenantIds: ['t1']`

#### Scenario: Múltiples tenants raíz

- **WHEN** se crea con `tenantIds: ['t1', 't2']`, `hasAddChildTenants: true`, donde t1 y t2 tienen descendientes
- **THEN** el payload contiene la unión de t1, t2, y todos sus descendientes, sin duplicados

### Requirement: Creación coordinada de IamUser para cuentas tipo USER

Cuando `payload.type === 'USER'` y `payload.user` está presente, `IamCreateAccountHandler` MUST, después de invocar `IamCreateAccountService.main`, invocar `IamCreateUserService.main` con un payload de user que incluya `id: <nuevo uuid>`, `accountId: payload.id`, y los campos `name, surname, avatar, mobile, langId, password` extraídos de `payload.user`. Adicionalmente MUST setear `isTwoFactorAuthenticationEnabled: false`, `rememberToken: null`, `meta: null`. Las dos llamadas MUST compartir un `operationId` común en `handlerMeta.repositoryOptions.auditing` con `operationSort: 1` (account) y `operationSort: 2` (user).

#### Scenario: Creación SERVICE no invoca user service

- **WHEN** se crea una cuenta con `type === 'SERVICE'` y `payload.user` ausente o presente
- **THEN** `IamCreateUserService.main` NO se invoca

#### Scenario: Creación USER invoca ambos services en orden

- **WHEN** se crea una cuenta con `type === 'USER'` y `payload.user: { name, surname, password, langId }`
- **THEN** primero se invoca `IamCreateAccountService.main` y luego `IamCreateUserService.main` con `accountId === payload.id`, ambos con `operationId` compartido

#### Scenario: Type USER sin payload.user

- **WHEN** se crea una cuenta con `type === 'USER'` pero `payload.user === undefined`
- **THEN** se lanza `BadRequestException` o `ConflictException` indicando que el bloque user es obligatorio para tipo USER

### Requirement: Detección de delta en update para recomputar derivados

`IamUpdateAccountByIdHandler` MUST detectar si `payload.clientId` o `payload.roleIds` difieren de los valores actuales en la base de datos. Si `clientId` cambia, MUST recomputar `dApplicationCodes`. Si `roleIds` cambia, MUST recomputar `dPermissions`. Si ninguno cambia, los campos derivados MUST permanecer intactos (no presentes en el payload pasado al service).

#### Scenario: Update solo de email no recomputa derivados

- **WHEN** se actualiza una cuenta cambiando solo `email`, sin tocar `clientId` ni `roleIds`
- **THEN** el payload pasado al `IamUpdateAccountByIdService.main` no contiene `dApplicationCodes` ni `dPermissions`

#### Scenario: Update con clientId nuevo recomputa dApplicationCodes

- **WHEN** se actualiza una cuenta cambiando `clientId` de A a B, donde B tiene applications `[{code:'X'}]`
- **THEN** el payload pasado al service contiene `dApplicationCodes: ['X']`

#### Scenario: Update con roleIds nuevo recomputa dPermissions

- **WHEN** se actualiza una cuenta cambiando `roleIds` de `['r1']` a `['r2']`, donde r2 tiene permisos `['p2']`
- **THEN** el payload pasado al service contiene `dPermissions: { all: ['p2'], r2: ['p2'] }`

### Requirement: Update coordinado del IamUser para cuentas USER

`IamUpdateAccountByIdHandler` MUST, cuando la cuenta existente tiene `type === 'USER'` y `payload.user` está presente, invocar `IamUpdateUserByIdService.main` con el `id` del user existente (recuperado de la relación 1:1) y los campos modificados. Si `payload.user.password` viene vacío (`''`, `null`, o `undefined`), el campo `password` MUST eliminarse del payload del user antes de pasarlo al service (no actualizar password en ese caso).

#### Scenario: Update SERVICE no invoca user service

- **WHEN** se actualiza una cuenta con `type === 'SERVICE'` con cualquier payload
- **THEN** `IamUpdateUserByIdService.main` NO se invoca

#### Scenario: Update USER con password nuevo

- **WHEN** se actualiza una cuenta USER con `payload.user: { name: 'Nuevo', password: 'NuevoPass1!' }`
- **THEN** se invoca `IamUpdateUserByIdService.main` con `{ id: <userId>, name: 'Nuevo', password: 'NuevoPass1!' }`

#### Scenario: Update USER con password vacío no actualiza password

- **WHEN** se actualiza una cuenta USER con `payload.user: { name: 'Nuevo', password: '' }`
- **THEN** se invoca `IamUpdateUserByIdService.main` con `{ id: <userId>, name: 'Nuevo' }` sin la propiedad `password`

#### Scenario: Update USER sin payload.user

- **WHEN** se actualiza una cuenta USER sin incluir `payload.user`
- **THEN** `IamUpdateUserByIdService.main` NO se invoca y la cuenta se actualiza con los campos de account solamente

### Requirement: Decoradores y eventos preservados

`IamCreateAccountHandler` reescrito MUST mantener los decoradores `@EmitEvent('iam.account.created')` y `@ApplySchema(IamAccountFieldSchema)`. `IamUpdateAccountByIdHandler` reescrito MUST mantener `@EmitEvent('iam.account.updated')` y `@ApplySchema(IamAccountFieldSchema)`. Estos decoradores se ejecutan automáticamente en cada llamada a `main()` (incluido dentro de `TestingModule`).

#### Scenario: Evento se emite en creación exitosa

- **WHEN** se invoca `IamCreateAccountHandler.main()` con un payload válido y la creación tiene éxito
- **THEN** el `EventEmitter2` recibe `emit('iam.account.created', <payload>)`

#### Scenario: Evento NO se emite si la validación falla

- **WHEN** se invoca el handler con un email duplicado y se lanza ConflictException
- **THEN** el `EventEmitter2` NO recibe ningún emit (la excepción aborta el flujo antes de la emisión)

### Requirement: Helper iamCreatePermissionsFromRoles disponible

El helper `iamCreatePermissionsFromRoles(roles)` MUST exponerse desde `backend/src/@app/iam/shared/functions/iam-create-permissions-from-roles.function.ts`. Su signatura: `(roles: IamRoleResponse[]) => AccountPermissions`. La estructura `AccountPermissions` MUST exponerse desde `backend/src/@app/iam/shared/iam-shared.types.ts` (o equivalente) como `{ all: string[]; [roleId: string]: string[] }`.

#### Scenario: Helper devuelve estructura agrupada

- **WHEN** se invoca con `roles: [{ id: 'r1', permissions: [{name:'p1'},{name:'p2'}] }]`
- **THEN** devuelve `{ all: ['p1', 'p2'], r1: ['p1', 'p2'] }`

#### Scenario: Helper deduplica en `all`

- **WHEN** se invoca con dos roles que comparten un permiso
- **THEN** el array `all` contiene cada permiso una sola vez

#### Scenario: Helper soporta array vacío

- **WHEN** se invoca con `roles: []`
- **THEN** devuelve `{ all: [] }`

### Requirement: Resolvers y controllers propagan currentAccount al handler

Los resolvers `IamCreateAccountResolver` e `IamUpdateAccountByIdResolver`, y sus equivalentes controllers REST, MUST decorar el parámetro `currentAccount` con `@CurrentAccount()` del paquete `@aurorajs.dev/core-back` y propagarlo al handler como segundo parámetro de `main()`, antes de `handlerMeta`.

#### Scenario: Resolver pasa currentAccount al handler

- **WHEN** un cliente autenticado invoca la mutación `iamCreateAccount`
- **THEN** el resolver llama a `handler.main(payload, currentAccount, { timezone, repositoryOptions: { auditing } })`

#### Scenario: Sin autenticación no llega al handler

- **WHEN** un cliente sin token invoca la mutación
- **THEN** el guard `AuthenticationJwtGuard` rechaza la petición antes de llegar al handler

