## MODIFIED Requirements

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

### Requirement: Resolvers y controllers propagan currentAccount al handler

Los resolvers `IamCreateAccountResolver` e `IamUpdateAccountByIdResolver` MUST decorar el parámetro `currentAccount` con `@CurrentAccount()` del paquete `@aurorajs.dev/core-back` y propagarlo al handler como segundo parámetro de `main()`, antes de `handlerMeta`. Los controllers REST equivalentes están retirados junto con el CRUD REST de `iam/account`.

#### Scenario: Resolver pasa currentAccount al handler

- **WHEN** un cliente autenticado invoca la mutación `iamCreateAccount`
- **THEN** el resolver llama a `handler.main(payload, currentAccount, { timezone, repositoryOptions: { auditing } })`

#### Scenario: Sin autenticación no llega al handler

- **WHEN** un cliente sin token invoca la mutación
- **THEN** el guard `AuthenticationJwtGuard` rechaza la petición antes de llegar al handler
