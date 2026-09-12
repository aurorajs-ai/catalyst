## ADDED Requirements

### Requirement: Las columnas derivadas son de solo lectura para cualquier cliente

Las tres columnas derivadas de `IamAccount` — `dApplicationCodes`, `dPermissions` y `dTenants` — MUST estar ausentes del contrato público de escritura en TODOS los transportes y en TODAS las operaciones de escritura (create, update-by-id y update masivo), y un intento de escribirlas MUST rechazarse con un error del cliente, nunca descartarse en silencio. Sobre GraphQL el rechazo ocurre en la validación del documento (el campo no existe en el input type); sobre REST ocurre en el saneamiento del payload, con `400` y un mensaje que nombra el campo. El rechazo MUST ser idéntico en las tres operaciones: ninguna de ellas puede quedar permisiva. Implementa `readonly-property-semantics` sobre este agregado; la matriz de superficies (formulario, inputs, field schema, lecturas, columna de persistencia) vive en esa capability y no se duplica aquí. La nueva regla de negocio declarada por este change en `iam/account` recoge el invariante de dominio.

Las tres columnas MUST seguir siendo legibles sin cambio alguno en detalle, listado y en la entidad que devuelve una escritura, y su columna de persistencia MUST permanecer intacta (sin migración).

#### Scenario: Update-by-id con dPermissions suministrado por el cliente

- **WHEN** llega una escritura REST a update-by-id cuyo payload incluye `dPermissions: { all: ['SUDO'] }`
- **THEN** la petición falla con `400`, el mensaje nombra `dPermissions`, y no se invoca al service de actualización

#### Scenario: Update masivo con dPermissions suministrado por el cliente

- **WHEN** llega una escritura REST al update masivo cuyo payload incluye `dPermissions: { all: ['SUDO'] }`
- **THEN** la petición falla con `400`, el mensaje nombra `dPermissions`, y no se invoca al service de actualización masiva

#### Scenario: Columna derivada de tipo array con un elemento null

- **WHEN** llega una escritura cuyo payload incluye `dTenants: ['tenant-a', null, 'tenant-b']`
- **THEN** la petición falla con `400` nombrando `dTenants` como campo de solo lectura, y no se persiste nada

#### Scenario: Create con una columna derivada suministrada por el cliente

- **WHEN** llega una escritura REST de creación cuyo payload incluye `dApplicationCodes: ['APP_HACKED']`
- **THEN** la petición falla con `400`, el mensaje nombra `dApplicationCodes`, y no se crea ninguna cuenta

#### Scenario: GraphQL no acepta la columna en el input

- **WHEN** se envía una mutación de creación, de update-by-id o de update masivo con `dApplicationCodes`, `dPermissions` o `dTenants` en el input
- **THEN** el servidor responde con un error de validación de campo desconocido y la operación no se ejecuta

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

## MODIFIED Requirements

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
