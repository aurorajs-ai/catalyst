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

### Requirement: Las columnas derivadas son de solo lectura para cualquier cliente

Las tres columnas derivadas de `IamAccount` — `dApplicationCodes`, `dPermissions` y `dTenants` — MUST estar ausentes del contrato público de escritura en los transportes vigentes y en TODAS sus operaciones de escritura (la mutación GraphQL `iamCreateAccount` y la mutación GraphQL `iamUpdateAccountById`), y un intento de escribirlas MUST rechazarse con un error del cliente, nunca descartarse en silencio. El CRUD REST de `iam/account` y el update masivo `iamUpdateAccounts` están retirados en ambos transportes, de modo que no existe otra superficie pública de escritura. El rechazo ocurre en la validación del documento GraphQL (el campo no existe en el input type) y MUST ser idéntico en las dos operaciones: ninguna de ellas puede quedar permisiva. Implementa `readonly-property-semantics` sobre este agregado; la matriz de superficies (formulario, inputs, field schema, lecturas, columna de persistencia) vive en esa capability y no se duplica aquí. Sucesor de BR-IAM-ACCOUNT-003 (a promover), que recoge el invariante de dominio.

Las tres columnas MUST seguir siendo legibles sin cambio alguno en detalle, listado y en la entidad que devuelve una escritura, y su columna de persistencia MUST permanecer intacta (sin migración).

#### Scenario: Update-by-id con dPermissions suministrado por el cliente

- **WHEN** se envía la mutación `iamUpdateAccountById` con `dPermissions` en el input
- **THEN** el servidor responde con un error de validación de campo desconocido y no se invoca al service de actualización

#### Scenario: Update masivo con dPermissions suministrado por el cliente

- **WHEN** un cliente intenta el update masivo de cuentas con `dPermissions` en el input
- **THEN** la operación `iamUpdateAccounts` no existe en ninguna capa (ni transporte ni service de aplicación) y no se escribe nada

#### Scenario: Columna derivada de tipo array con un elemento null

- **WHEN** se envía una mutación de escritura de cuenta con `dTenants: ['tenant-a', null, 'tenant-b']` en el input
- **THEN** el servidor responde con un error de validación de campo desconocido, y no se persiste nada

#### Scenario: Create con una columna derivada suministrada por el cliente

- **WHEN** se envía la mutación `iamCreateAccount` con `dApplicationCodes: ['APP_HACKED']` en el input
- **THEN** el servidor responde con un error de validación de campo desconocido y no se crea ninguna cuenta

#### Scenario: GraphQL no acepta la columna en el input

- **WHEN** se envía la mutación de creación o la de update-by-id con `dApplicationCodes`, `dPermissions` o `dTenants` en el input
- **THEN** el servidor responde con un error de validación de campo desconocido y la operación no se ejecuta

#### Scenario: No existe superficie REST ni masiva de escritura

- **WHEN** un cliente intenta escribir una cuenta por REST o con la mutación `iamUpdateAccounts`
- **THEN** ni la ruta REST ni la mutación existen, por lo que ninguna petición por ellas puede escribir las columnas derivadas

#### Scenario: La lectura no cambia

- **WHEN** se consulta una cuenta por detalle, por listado o como valor de retorno de una escritura
- **THEN** `dApplicationCodes`, `dPermissions` y `dTenants` se devuelven con su valor persistido, igual que antes del cambio

### Requirement: La escritura server-side de las columnas derivadas no pasa por el rechazo

Todo cálculo server-side de las tres columnas derivadas MUST poder persistirlas en la MISMA escritura que el resto del payload. Esto vale tanto para el cómputo que ocurre dentro de los handlers de cuenta (create y update-by-id) como para los escritores que invocan directamente un service de escritura sin atravesar el saneamiento — el recompute de `dPermissions` en cada emisión de token (BR-IAM-ACCOUNT-001) y el seeder de arranque. Ningún service de escritura de `IamAccount` MUST decorarse con el saneamiento de payload: hacerlo convertiría cada una de esas escrituras legítimas en un `400`.

#### Scenario: Recompute por cambio de clientId

- **WHEN** se actualiza una cuenta cambiando `clientId` a un cliente cuyas applications son `[{code:'X'}]`
- **THEN** el payload que llega al service contiene `dApplicationCodes: ['X']` y la escritura se persiste sin error

#### Scenario: Recompute de dPermissions en emisión de token

- **WHEN** una emisión de token dispara el recompute de `dPermissions` y el snapshot recomputado difiere del almacenado
- **THEN** el snapshot nuevo se persiste mediante el service de update-by-id sin producir ningún error de campo de solo lectura

#### Scenario: Creación server-side de una cuenta

- **WHEN** el arranque del sistema o una provisión interna crea una cuenta invocando directamente el service de creación con las tres columnas derivadas calculadas
- **THEN** la cuenta se crea con esos valores y no se produce ningún error de campo de solo lectura

### Requirement: Cómputo server-side de dApplicationCodes

`IamCreateAccountHandler` MUST derivar `dApplicationCodes` de las applications del cliente referenciado, y el valor derivado MUST ser el único que llegue al service de creación. El handler MUST obtener el cliente (incluyendo su relación `applications`) y mapear los códigos. La propiedad NO forma parte del contrato público de escritura: un payload entrante que la incluya se rechaza antes de llegar al cuerpo del handler (ver "Las columnas derivadas son de solo lectura para cualquier cliente"), de modo que el handler nunca observa un valor entrante que deba ignorar.

#### Scenario: Cliente con tres applications

- **WHEN** se crea una cuenta con `clientId` apuntando a un cliente cuyas applications son `[{code:'A'},{code:'B'},{code:'C'}]`
- **THEN** el payload pasado al `IamCreateAccountService` contiene `dApplicationCodes: ['A', 'B', 'C']`

#### Scenario: Cliente sin applications

- **WHEN** se crea una cuenta con `clientId` apuntando a un cliente sin applications
- **THEN** el payload pasado al service contiene `dApplicationCodes: []`

#### Scenario: Cliente inexistente

- **WHEN** se crea una cuenta con `clientId` que no corresponde a ningún cliente
- **THEN** se propaga la excepción del fetch (NotFoundException o equivalente) sin invocar al service de creación

#### Scenario: Valor entrante de dApplicationCodes

- **WHEN** se envía una creación cuyo payload incluye `dApplicationCodes`
- **THEN** la petición se rechaza con `400` nombrando el campo, y no se crea ninguna cuenta

### Requirement: Cómputo server-side de dPermissions

`IamCreateAccountHandler` MUST derivar `dPermissions` de los roles asignados, y la estructura derivada MUST ser la única que llegue al service de creación. La estructura MUST tener forma `{ all: string[], [roleId]: string[] }` con `all` siendo la unión de los permisos de todos los roles, y cada `[roleId]` la lista de permisos de ese rol específico. La propiedad NO forma parte del contrato público de escritura: un payload entrante que la incluya se rechaza antes de llegar al cuerpo del handler (ver "Las columnas derivadas son de solo lectura para cualquier cliente"). Este rechazo es también la defensa contra la escalada de privilegios por payload: un cliente no puede inyectar un snapshot de permisos que el guard de autorización leería después.

#### Scenario: Roles con permisos solapados

- **WHEN** se crea una cuenta con `roleIds: ['r1', 'r2']` donde `r1` tiene permisos `[p1, p2]` y `r2` tiene permisos `[p2, p3]`
- **THEN** el payload pasado al service contiene `dPermissions: { all: ['p1', 'p2', 'p3'], r1: ['p1', 'p2'], r2: ['p2', 'p3'] }`

#### Scenario: Sin roles asignados

- **WHEN** se crea una cuenta con `roleIds: []` o `roleIds: undefined`
- **THEN** el payload pasado al service contiene `dPermissions: { all: [] }`

#### Scenario: Valor entrante de dPermissions

- **WHEN** se envía una creación cuyo payload incluye `dPermissions`
- **THEN** la petición se rechaza con `400` nombrando el campo, y no se crea ninguna cuenta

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

`IamUpdateAccountByIdHandler` MUST detectar si `payload.clientId` o `payload.roleIds` difieren de los valores actuales en la base de datos. Si `clientId` cambia, MUST recomputar `dApplicationCodes`. Si `roleIds` cambia, MUST recomputar `dPermissions`. Si ninguno cambia, los campos derivados MUST permanecer intactos: no presentes en el payload pasado al service, y por tanto no escritos. El recompute ocurre en el cuerpo del handler, DESPUÉS del saneamiento del payload, sobre un tipo de payload interno más ancho que el input público — el rechazo de la propiedad suministrada por el cliente no puede impedirlo.

#### Scenario: Update solo de email no recomputa derivados

- **WHEN** se actualiza una cuenta cambiando solo `email`, sin tocar `clientId` ni `roleIds`
- **THEN** el payload pasado al `IamUpdateAccountByIdService.main` no contiene `dApplicationCodes` ni `dPermissions`

#### Scenario: Update con clientId nuevo recomputa dApplicationCodes

- **WHEN** se actualiza una cuenta cambiando `clientId` de A a B, donde B tiene applications `[{code:'X'}]`
- **THEN** el payload pasado al service contiene `dApplicationCodes: ['X']`

#### Scenario: Update con roleIds nuevo recomputa dPermissions

- **WHEN** se actualiza una cuenta cambiando `roleIds` de `['r1']` a `['r2']`, donde r2 tiene permisos `['p2']`
- **THEN** el payload pasado al service contiene `dPermissions: { all: ['p2'], r2: ['p2'] }`

#### Scenario: Expansión de tenants hijos sigue escribiendo dTenants

- **WHEN** se actualiza una cuenta con `tenantIds: ['t1']` y `hasAddChildTenants: true`, donde `t1` tiene descendientes
- **THEN** el payload pasado al service contiene `tenantIds` y `dTenants` con la unión expandida y deduplicada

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

`IamCreateAccountHandler` reescrito MUST mantener los decoradores `@EmitEvent('iam.account.created')` y `@ApplySchema({ schema: IamAccountFieldSchema, operation: 'create' })`. `IamUpdateAccountByIdHandler` reescrito MUST mantener `@EmitEvent('iam.account.updated')` y `@ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })`. Estos decoradores se ejecutan automáticamente en cada llamada a `main()` (incluido dentro de `TestingModule`).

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

Los resolvers `IamCreateAccountResolver` e `IamUpdateAccountByIdResolver` MUST decorar el parámetro `currentAccount` con `@CurrentAccount()` del paquete `@aurorajs.dev/core-back` y propagarlo al handler como segundo parámetro de `main()`, antes de `handlerMeta`. Los controllers REST equivalentes están retirados junto con el CRUD REST de `iam/account`.

#### Scenario: Resolver pasa currentAccount al handler

- **WHEN** un cliente autenticado invoca la mutación `iamCreateAccount`
- **THEN** el resolver llama a `handler.main(payload, currentAccount, { timezone })`, sin metadatos de auditoría: la auditoría la registra el repositorio con la identidad del contexto de petición

#### Scenario: Sin autenticación no llega al handler

- **WHEN** un cliente sin token invoca la mutación
- **THEN** el guard `AuthenticationJwtGuard` rechaza la petición antes de llegar al handler
