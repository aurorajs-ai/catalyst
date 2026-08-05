## MODIFIED Requirements

### Requirement: Validación de unicidad pre-INSERT con error localizado

`IamCreateAccountHandler` MUST validar la unicidad de `email`, `username` y `code` antes de invocar el service de creación. La validación MUST ejecutarse contra registros activos (no soft-deleted) y, en caso de conflicto, MUST lanzar `ConflictException` con un cuerpo conforme al contrato de errores traducidos: `statusCode` igual al status real de la excepción (409), `message`, `translation` y `params`. El campo de interpolaciones MUST llamarse `params` y NO `placeholders`: el frontend lee `originalError.params`, y `placeholders` no lo lee ningún consumidor del repositorio, por lo que un cuerpo con esa clave entrega un mensaje con las interpolaciones sin sustituir.

#### Scenario: Email duplicado

- **WHEN** se invoca el handler con un payload cuyo `email` coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.statusCode === 409`, `body.translation === 'iam.error.uniqueEmail'` y `body.params.email === payload.email`, sin invocar a `IamCreateAccountService.main`

#### Scenario: Username duplicado

- **WHEN** se invoca el handler con un payload cuyo `username` coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.statusCode === 409`, `body.translation === 'iam.error.uniqueUsername'` y `body.params.username === payload.username`

#### Scenario: Code duplicado (si payload.code presente)

- **WHEN** se invoca el handler con un payload cuyo `code` (no nulo) coincide con una cuenta existente
- **THEN** se lanza `ConflictException` con `body.statusCode === 409`, `body.translation === 'iam.error.uniqueCode'` y `body.params.code === payload.code`

#### Scenario: Code nulo no se valida

- **WHEN** se invoca el handler con `payload.code === null` o `payload.code === undefined`
- **THEN** la validación de unicidad de code se omite y la creación procede

#### Scenario: El cuerpo no declara placeholders

- **WHEN** se inspecciona el cuerpo de cualquiera de los tres errores de unicidad
- **THEN** el cuerpo declara `params` y no declara `placeholders`

### Requirement: Validación de no escalado de privilegios

`IamCreateAccountHandler` MUST recibir el `currentAccount` (la cuenta autenticada que ejecuta la mutación) como parámetro explícito. Si `currentAccount.dPermissions.all` NO contiene `IamPermissions.SUDO`, todos los permisos calculados para la nueva cuenta (`computed.all`) MUST estar contenidos en `currentAccount.dPermissions.all`. Si la condición no se cumple, MUST lanzarse `ConflictException` con `translation: 'iam.error.insufficientPermissions'` y un `statusCode` en el cuerpo igual al status real de la excepción (409). El cuerpo MUST NOT declarar `statusCode: 401`: el transporte devuelve 409 y un cuerpo que anuncia 401 miente al cliente sobre el status de la respuesta.

#### Scenario: Caller con SUDO puede asignar cualquier rol

- **WHEN** un caller con `dPermissions.all` que incluye `IamPermissions.SUDO` crea una cuenta con roles que tienen permisos no presentes en su propia cuenta
- **THEN** la validación pasa y la creación procede

#### Scenario: Caller sin SUDO con permisos suficientes

- **WHEN** un caller con `dPermissions.all === ['p1', 'p2', 'p3']` crea una cuenta cuyos roles otorgan `['p1', 'p2']`
- **THEN** la validación pasa y la creación procede

#### Scenario: Caller sin SUDO sin permisos suficientes

- **WHEN** un caller con `dPermissions.all === ['p1', 'p2']` crea una cuenta cuyos roles otorgan `['p1', 'p3']`
- **THEN** se lanza `ConflictException` con `body.statusCode === 409` y `body.translation === 'iam.error.insufficientPermissions'`

#### Scenario: El cuerpo no anuncia un status falso

- **WHEN** se inspecciona el cuerpo del error de escalado de privilegios
- **THEN** su `statusCode` coincide con el status HTTP que devuelve `exception.getStatus()`
