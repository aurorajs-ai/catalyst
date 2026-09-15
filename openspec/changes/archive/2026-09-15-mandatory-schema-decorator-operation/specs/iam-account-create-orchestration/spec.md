## MODIFIED Requirements

### Requirement: Decoradores y eventos preservados

`IamCreateAccountHandler` reescrito MUST mantener los decoradores `@EmitEvent('iam.account.created')` y `@ApplySchema({ schema: IamAccountFieldSchema, operation: 'create' })`. `IamUpdateAccountByIdHandler` reescrito MUST mantener `@EmitEvent('iam.account.updated')` y `@ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })`. Estos decoradores se ejecutan automáticamente en cada llamada a `main()` (incluido dentro de `TestingModule`).

#### Scenario: Evento se emite en creación exitosa

- **WHEN** se invoca `IamCreateAccountHandler.main()` con un payload válido y la creación tiene éxito
- **THEN** el `EventEmitter2` recibe `emit('iam.account.created', <payload>)`

#### Scenario: Evento NO se emite si la validación falla

- **WHEN** se invoca el handler con un email duplicado y se lanza ConflictException
- **THEN** el `EventEmitter2` NO recibe ningún emit (la excepción aborta el flujo antes de la emisión)
