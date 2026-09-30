## ADDED Requirements

### Requirement: `excludedOperations` accepts a layer-qualified entry

Each item of a module's `excludedOperations` SHALL be either a plain operation name (the existing form) or a layer-qualified entry `{ operation: <operation name>, layers: [<layer>, ...] }`. The layer vocabulary SHALL be exactly `api`, `app` and `ui`:

- `api` — the operation's `@api` controller and resolver files, and every emission gated by them (the `@api` barrel entries, the GraphQL mutation or query field in the module SDL).
- `app` — the operation's `@app` handler AND service files, and their `@app` barrel entries.
- `ui` — every frontend emission of the operation: route, list affordance, GraphQL document, detail-config mutation object, resolver options, dialog wiring.

A plain operation name SHALL mean "every layer the operation has". Both forms MAY appear in the same list. The generator SHALL validate the declared list when the schema is loaded, so a malformed entry fails before anything is written. Every reader of the list SHALL resolve it through one pure function into the set of excluded layers per operation, and nothing derived SHALL be stored on the schema, so no two emission sites can interpret the same entry differently. Two entries for the same operation SHALL combine as the union of their layers.

The YAML declares; the generator does not infer. Excluding one layer SHALL NOT exclude any other layer of the same operation, nor any layer of another operation, and the generator SHALL NOT reject a combination of layers because it looks incoherent (for example `[app]` alone, which leaves an emitted resolver importing a missing handler, or `[api]` without `ui`, which leaves the frontend calling a missing mutation). Those combinations are visible at the consumer's type check and build, and are the developer's declaration to fix.

#### Scenario: A qualified entry excludes only the listed layers

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `api` and `ui` layers
- **AND** it is not excluded from the `app` layer

#### Scenario: A plain string excludes every layer

- **GIVEN** a module whose `excludedOperations` contains `create`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from `api`, `app` and `ui`

#### Scenario: Plain and qualified entries coexist

- **GIVEN** a module whose `excludedOperations` is `[deleteById, { operation: create, layers: [api, ui] }]`
- **WHEN** the module is generated
- **THEN** `deleteById` is excluded from every layer it has and `create` only from `api` and `ui`

#### Scenario: An incoherent but valid combination is generated as declared

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the module is generated
- **THEN** generation completes without a warning or error about the combination
- **AND** the `@api` create controller and resolver are emitted while the `@app` create handler and service are not

### Requirement: An invalid layer-qualified entry fails at schema load

The generator SHALL abort at schema load, before any file is written, when an `excludedOperations` item is malformed or declares a layer the operation does not have. The error SHALL name the `<bc>/<module>`, the offending item and, for a layer error, the layers the operation supports. The following SHALL be errors:

- an object item without `operation` or without `layers`, with a key other than those two, with an empty `layers` list, or with a `layers` value that is not a list of strings;
- a layer name outside `api`, `app`, `ui`;
- a layer the operation has no emission for — for example `{ operation: deleteById, layers: [api] }` (the operation has no generated `@api` or `@app` artifact) or `{ operation: count, layers: [ui] }` (the operation has no frontend emission).

The supported layers of each operation SHALL be derived from the generator's own declaration of which artifacts belong to which operation, not from a second hand-maintained table, so the two cannot drift. An unknown operation name keeps today's behavior for plain strings; for a qualified entry it SHALL be an error, because no layer can be supported.

This validation repairs the declaration where it is born: without it, `{ operation: deleteById, layers: [api] }` would generate silently as if it were absent.

#### Scenario: A layer the operation does not have is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: deleteById, layers: [api] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the layers `deleteById` supports
- **AND** no file is written

#### Scenario: An unknown layer name is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the valid layer names

#### Scenario: A malformed entry is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create }` or `{ operation: create, layers: [] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the entry

### Requirement: Plain-string `excludedOperations` generate byte-identical output

Introducing the layer-qualified form SHALL NOT change the output of any schema whose `excludedOperations` contains only plain strings. For such a schema every emitted backend and frontend file, every in-place patch (routes, barrels, SDL) and every module lock entry SHALL be byte-identical to the output of the generator before this change. The guarantee SHALL be pinned by a test that generates a plain-`create`-excluding module through the backend and frontend emission paths and compares the result against the output of the same module expressed with the fully qualified equivalent `{ operation: create, layers: [api, app, ui] }` and against a stored expectation of the pre-change output.

#### Scenario: A plain `create` exclusion generates what it generated before

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend and frontend module codegen run
- **THEN** every emitted file is byte-identical to the pre-change output of the same schema

#### Scenario: A plain string equals its fully qualified form

- **GIVEN** two copies of a module, one declaring `create` and the other `{ operation: create, layers: [api, app, ui] }`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

### Requirement: The official grammar publishes the qualified entry as a new version

The layer-qualified entry SHALL be published as a new grammar version, `aurora-2.1.json`, in the `aurora-json-schema` repository; `aurora-2.0.json` SHALL stay unchanged, because a grown vocabulary is a version bump. In `aurora-2.1.json` each item of `excludedOperationDefinition` SHALL be one of: a member of the operation enum, or an object with exactly the required keys `operation` (a member of the operation enum) and `layers` (a non-empty list of unique members of `api`, `app`, `ui`), with no additional properties. The version SHALL ship with a positive fixture that uses both item forms and negative fixtures for an unknown layer, an empty `layers` list, a missing key and an additional key, and SHALL be listed in the repository's `catalog.json`. The grammar cannot express which layers each operation supports; that check stays in the generator's load-time validation.

#### Scenario: The positive fixture validates

- **GIVEN** `aurora-2.1.json` and a fixture whose `excludedOperations` mixes `deleteById` and `{ operation: create, layers: [api, ui] }`
- **WHEN** the fixture is validated against the schema
- **THEN** validation passes

#### Scenario: An unknown layer fails validation

- **GIVEN** a fixture whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the fixture is validated against `aurora-2.1.json`
- **THEN** validation fails

#### Scenario: The previous version is untouched

- **WHEN** the change is applied
- **THEN** `aurora-2.0.json` has no difference
