## MODIFIED Requirements

### Requirement: A layer-qualified exclusion splits `@api` from `@app` emission

The backend generator SHALL decide the layer of every operation artifact from its location and kind: a REST controller or REST DTO under `src/@api/` belongs to the `rest` layer, a resolver or the operation's query or mutation field in the module SDL belongs to the `graphql` layer, and an artifact under `src/@app/` belongs to the `app` layer. The `api` layer is the shorthand of `rest` plus `graphql`. An artifact SHALL be suppressed only when its operation is excluded from ITS layer. The same decision SHALL govern the file walk (which files are written), the `@api` and `@app` module barrels (which classes are exported and registered), and the module SDL (which mutation or query field is declared), so a file that is not written is never exported, registered or declared.

Excluding `rest` SHALL remove the operation's controllers and REST DTOs and their barrel entries and module registration, and SHALL keep its resolvers and SDL fields. Excluding `graphql` SHALL remove the operation's resolvers and SDL fields and their barrel entries and module registration, and SHALL keep its controllers.

The `app` layer SHALL cover the handler AND the service of the operation together. The handler is the application use case (schema sanitizing, event emission), not an API piece, so `[api]`, `[rest]` and `[graphql]` keep it and `[app]` removes it with the service.

Excluding the `graphql` layer (directly or through `api`) of `create` SHALL NOT remove the `<Bc>Create<Mod>Input` type from the module SDL: the kept `@app` create service imports it from `@api/graphql`. SDL input and output types that the `@app` layer imports stay emitted whatever the excluded layers.

#### Scenario: Public create excluded, internal create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create controller and resolver (and their specs) are not written
- **AND** the `<Bc><Mod>ApiControllers` and `<Bc><Mod>ApiResolvers` barrel arrays do not reference them
- **AND** the module SDL declares no `<bc>Create<Mod>` mutation but still declares `<Bc>Create<Mod>Input`
- **AND** the `@app` create handler and service are written and exported by the `@app` module barrel and its bounded-context arrays

#### Scenario: REST excluded, GraphQL kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create controller and the REST create DTO (and their specs) are not written
- **AND** the `<Bc><Mod>ApiControllers` barrel array does not reference the controller
- **AND** the create resolver is written and registered, and the module SDL still declares the `<bc>Create<Mod>` mutation
- **AND** the `@app` create handler and service are written and exported

#### Scenario: GraphQL excluded, REST kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [graphql] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create resolver (and its spec) is not written and the `<Bc><Mod>ApiResolvers` barrel array does not reference it
- **AND** the module SDL declares no `<bc>Create<Mod>` mutation but still declares `<Bc>Create<Mod>Input`
- **AND** the create controller and the REST create DTO are written and registered
- **AND** the `@app` create handler and service are written and exported

#### Scenario: Application create excluded, API create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@app` create handler and service are neither written nor exported
- **AND** the `@api` create controller and resolver are written and registered, exactly as declared

#### Scenario: Plain exclusion still removes the full vertical

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend module codegen runs
- **THEN** neither the `@api` create controller, REST DTO and resolver nor the `@app` create handler and service are written, exported or declared

## ADDED Requirements

### Requirement: Read and by-id operations are excludable per layer

The operations `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById` SHALL each map their generated artifacts to the layers of the exclusion vocabulary: the REST controller to `rest`, the resolver and the query or mutation field in the module SDL to `graphql`, and the handler and service to `app`. The `create` operation SHALL map its REST DTO to its `rest` layer, in addition to the artifacts it already maps. Listing one of these operations in `excludedOperations` SHALL therefore suppress exactly the artifacts of the layers it is excluded from, and a plain string SHALL suppress every one of them.

#### Scenario: A paginate excluded from every transport keeps its handler

- **GIVEN** a module whose `excludedOperations` contains `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `paginate` controller, resolver and SDL query field are not written, exported, registered or declared
- **AND** the `@app` `paginate` handler and service are written and exported

#### Scenario: A plain deleteById removes its whole backend vertical

- **GIVEN** a module whose `excludedOperations` contains the plain string `deleteById`
- **WHEN** the backend module codegen runs
- **THEN** the `deleteById` controller, resolver, SDL mutation field, `@app` handler and service are not written, exported, registered or declared

#### Scenario: A by-id read excluded from REST only

- **GIVEN** a module whose `excludedOperations` contains `{ operation: findById, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the `findById` controller is not written or registered
- **AND** the `findById` resolver, SDL query field, handler and service are written and kept

#### Scenario: The create REST DTO follows the rest layer

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the REST DTO of `create` is not written
