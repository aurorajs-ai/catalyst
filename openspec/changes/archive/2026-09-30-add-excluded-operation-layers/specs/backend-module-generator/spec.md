## ADDED Requirements

### Requirement: A layer-qualified exclusion splits `@api` from `@app` emission

The backend generator SHALL decide the layer of every operation artifact from its location: an artifact under `src/@api/` belongs to the `api` layer, an artifact under `src/@app/` to the `app` layer. An artifact SHALL be suppressed only when its operation is excluded from ITS layer. The same decision SHALL govern the file walk (which files are written), the `@api` and `@app` module barrels (which classes are exported and registered), and the module SDL (which mutation or query field is declared), so a file that is not written is never exported, registered or declared.

The `app` layer SHALL cover the handler AND the service of the operation together. The handler is the application use case (schema sanitizing, event emission), not an API piece, so `[api]` keeps it and `[app]` removes it with the service.

Excluding the `api` layer of `create` SHALL NOT remove the `<Bc>Create<Mod>Input` type from the module SDL: the kept `@app` create service imports it from `@api/graphql`.

#### Scenario: Public create excluded, internal create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create controller and resolver (and their specs) are not written
- **AND** the `<Bc><Mod>ApiControllers` and `<Bc><Mod>ApiResolvers` barrel arrays do not reference them
- **AND** the module SDL declares no `<bc>Create<Mod>` mutation but still declares `<Bc>Create<Mod>Input`
- **AND** the `@app` create handler and service are written and exported by the `@app` module barrel and its bounded-context arrays

#### Scenario: Application create excluded, API create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@app` create handler and service are neither written nor exported
- **AND** the `@api` create controller and resolver are written and registered, exactly as declared

#### Scenario: Plain exclusion still removes the full vertical

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend module codegen runs
- **THEN** neither the `@api` create controller and resolver nor the `@app` create handler and service are written, exported or declared, as before this change

### Requirement: An operation-exclusion guard is satisfied only by the full exclusion of the operation

Every generation-time guard that requires an operation to be excluded SHALL be satisfied only when that operation is excluded from EVERY layer it has — by a plain string, or by a qualified entry (or union of entries) listing all of its layers. A partial exclusion leaves part of the operation's surface emitted, and the guards protect against exactly that surface. The guards covered are:

- a module declaring a masked (`secret` or `password`) property requires `getRaw` excluded;
- a tenant-scoped module (`hasTenant: true` with a resolved tenant property) requires `getRaw` and `upsert` excluded;
- a module declaring a `createOnly` property requires `upsert` excluded (see `create-only-property-semantics`).

Each guard SHALL keep its existing error message, remedy and abort-before-write behavior; a partially excluded operation SHALL trigger the same error as a non-excluded one.

#### Scenario: A tenant module with getRaw excluded only from the API still aborts

- **GIVEN** a tenant-scoped module whose `excludedOperations` contains `upsert` and `{ operation: getRaw, layers: [api] }`
- **WHEN** generation runs
- **THEN** generation aborts with the existing error naming the bounded context, the module, the tenant column and `getRaw`
- **AND** no file is written

#### Scenario: A qualified entry listing every layer satisfies the guard

- **GIVEN** a tenant-scoped module whose `excludedOperations` contains `upsert` and `{ operation: getRaw, layers: [api, app] }`
- **WHEN** generation runs
- **THEN** the guard is satisfied and neither the `getRaw` nor the `upsert` vertical is emitted

#### Scenario: A masked module with getRaw excluded only from the application layer aborts

- **GIVEN** a module declaring a `secret` property whose `excludedOperations` contains `{ operation: getRaw, layers: [app] }`
- **WHEN** generation runs
- **THEN** generation aborts with the existing masked-property error naming the module, the property and the remedy
