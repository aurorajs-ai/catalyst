## MODIFIED Requirements

### Requirement: `excludedOperations` accepts a layer-qualified entry

Each item of a module's `excludedOperations` SHALL be either a plain operation name (the existing form) or a layer-qualified entry `{ operation: <operation name>, layers: [<layer>, ...] }`. The layer vocabulary SHALL be exactly `api`, `rest`, `graphql`, `app` and `ui`:

- `rest` — the operation's REST controller files and its REST DTO files, and every emission gated by them (their `@api` barrel entries and module registration).
- `graphql` — the operation's resolver files and its query or mutation field in the module SDL, and every emission gated by them (their `@api` barrel entries and module registration).
- `api` — shorthand that resolves to `rest` plus `graphql`. Listing `api` together with `rest` or `graphql` SHALL resolve to the union, without an error.
- `app` — the operation's `@app` handler AND service files, and their `@app` barrel entries.
- `ui` — every frontend emission of the operation: route, list affordance, GraphQL document, detail-config mutation object, resolver options, dialog wiring.

A plain operation name SHALL mean "every layer the operation has". Both forms MAY appear in the same list. The generator SHALL validate the declared list when the schema is loaded, so a malformed entry fails before anything is written. Every reader of the list SHALL resolve it through one pure function into the set of excluded layers per operation, and nothing derived SHALL be stored on the schema, so no two emission sites can interpret the same entry differently. Two entries for the same operation SHALL combine as the union of their layers.

The YAML declares; the generator does not infer. Excluding one layer SHALL NOT exclude any other layer of the same operation, nor any layer of another operation, and the generator SHALL NOT reject a combination of layers because it looks incoherent (for example `[app]` alone, which leaves an emitted resolver importing a missing handler, `[api]` without `ui`, which leaves the frontend calling a missing mutation, or `[graphql]` without `ui`, which leaves the frontend document pointing at a missing SDL field). Those combinations are visible at the consumer's type check and build, and are the developer's declaration to fix.

#### Scenario: A qualified entry excludes only the listed layers

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `rest`, `graphql` and `ui` layers
- **AND** it is not excluded from the `app` layer

#### Scenario: `api` is the shorthand of `rest` and `graphql`

- **GIVEN** two copies of a module, one declaring `{ operation: create, layers: [api] }` and the other `{ operation: create, layers: [rest, graphql] }`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: `rest` alone excludes only the REST transport

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `rest` layer only
- **AND** its resolver and SDL field, its `@app` handler and service and its frontend emission are still generated

#### Scenario: `graphql` alone excludes only the GraphQL transport

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [graphql] }`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from the `graphql` layer only
- **AND** its REST controller and REST DTO, its `@app` handler and service and its frontend emission are still generated

#### Scenario: `api` together with `rest` resolves to the union

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, rest] }`
- **WHEN** the module is generated
- **THEN** generation completes without an error
- **AND** the operation is excluded from `rest` and `graphql`

#### Scenario: A plain string excludes every layer

- **GIVEN** a module whose `excludedOperations` contains `create`
- **WHEN** the module is generated
- **THEN** the `create` operation is excluded from `rest`, `graphql`, `app` and `ui`

#### Scenario: Plain and qualified entries coexist

- **GIVEN** a module whose `excludedOperations` is `[deleteById, { operation: create, layers: [api, ui] }]`
- **WHEN** the module is generated
- **THEN** `deleteById` is excluded from every layer it has and `create` only from `rest`, `graphql` and `ui`

#### Scenario: An incoherent but valid combination is generated as declared

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the module is generated
- **THEN** generation completes without a warning or error about the combination
- **AND** the `@api` create controller and resolver are emitted while the `@app` create handler and service are not

### Requirement: An invalid layer-qualified entry fails at schema load

The generator SHALL abort at schema load, before any file is written, when an `excludedOperations` item is malformed or declares a layer the operation does not have. The error SHALL name the `<bc>/<module>`, the offending item and, for a layer error, the layers the operation supports. The following SHALL be errors:

- an object item without `operation` or without `layers`, with a key other than those two, with an empty `layers` list, or with a `layers` value that is not a list of strings;
- a layer name outside `api`, `rest`, `graphql`, `app`, `ui`;
- a layer the operation has no emission for — for example `{ operation: count, layers: [ui] }` (the operation has no frontend emission).

The supported layers of each operation SHALL be derived from the generator's own declaration of which artifacts belong to which operation, not from a second hand-maintained table, so the two cannot drift. An unknown operation name keeps today's behavior for plain strings; for a qualified entry it SHALL be an error, because no layer can be supported.

This validation repairs the declaration where it is born: without it, `{ operation: count, layers: [ui] }` would generate silently as if it were absent.

#### Scenario: A layer the operation does not have is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: count, layers: [ui] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the layers `count` supports
- **AND** no file is written

#### Scenario: An unknown layer name is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the entry and the valid layer names `api`, `rest`, `graphql`, `app` and `ui`

#### Scenario: A malformed entry is rejected

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create }` or `{ operation: create, layers: [] }`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the entry

### Requirement: Plain-string `excludedOperations` generate byte-identical output

Introducing the layer-qualified form SHALL NOT change the output of any schema whose `excludedOperations` contains only plain strings, for every operation whose generated artifact set is unchanged by this change. For such a schema every emitted backend and frontend file, every in-place patch (routes, barrels, SDL) and every module lock entry SHALL be byte-identical to the output of the generator before the change. A layer-qualified entry that declares `api` SHALL produce the same output as before `api` was split into `rest` and `graphql`. The guarantee SHALL be pinned by a test that generates a module through the backend and frontend emission paths and compares the result against the output of the same module expressed with the fully qualified equivalent `{ operation: <operation>, layers: [api, app, ui] }` and against a stored expectation of the pre-change output.

The operations `create`, `updateById`, `deleteById`, `find`, `findById`, `get` and `paginate` are the deliberate exception: a plain string naming one of them SHALL now remove every artifact the generator declares for that operation, including its `@app` handler and service and, for `create`, its REST DTO. This is a breaking change of the generator, taken on purpose so that a plain string means "every layer the operation has" for every operation that has layers. A schema that needs the `@app` artifact of such an operation SHALL declare the layer-qualified form that keeps `app`.

#### Scenario: A plain `create` exclusion generates what it generated before

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend and frontend module codegen run
- **THEN** every emitted file is byte-identical to the pre-change output of the same schema, except that the `create` REST DTO is no longer emitted

#### Scenario: A plain exclusion of an operation with an unchanged artifact set generates what it generated before

- **GIVEN** a module whose `excludedOperations` contains a plain string naming an operation outside the exception list (for example `count`)
- **WHEN** the backend and frontend module codegen run
- **THEN** every emitted file is byte-identical to the pre-change output of the same schema

#### Scenario: A qualified `api` entry generates what it generated before the split, except the `create` REST DTO

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the backend and frontend module codegen run
- **THEN** the controller, resolver, SDL field and `@api` barrel entries of `create` are not emitted
- **AND** its REST DTO is not emitted either, because `api` includes `rest` and the `create` entry now maps its DTO to `rest`
- **AND** every other emitted file is byte-identical to the output of the generator before `api` was split

For every operation whose artifact set did not change, a qualified `api` entry SHALL generate output byte-identical to the output before `api` was split.

#### Scenario: A plain string equals its fully qualified form

- **GIVEN** two copies of a module, one declaring `create` and the other `{ operation: create, layers: [rest, graphql, app, ui] }`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: A plain `deleteById` now removes its backend artifacts

- **GIVEN** a module whose `excludedOperations` contains the plain string `deleteById`
- **WHEN** the backend module codegen runs
- **THEN** the `deleteById` controller, resolver, SDL field, `@app` handler and service are not emitted

#### Scenario: A plain `create` now removes its REST DTO

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend module codegen runs
- **THEN** the `create` REST DTO is not emitted, in addition to its controller, resolver, handler and service

#### Scenario: A schema keeps the `@app` artifact by qualifying the entry

- **GIVEN** a module whose `excludedOperations` contains `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `paginate` `@app` handler and service are still emitted

### Requirement: The official grammar accepts the qualified entry in the latest version

The layer-qualified entry SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository. A new grammar version is earned only by a backward-incompatible change, and the qualified entry is backward-compatible: every plain string stays valid, and `api` stays a valid layer. In `aurora-2.0.json` each item of `excludedOperationDefinition` SHALL be one of: a member of the operation enum, or an object with exactly the required keys `operation` (a member of the operation enum) and `layers` (a non-empty list of unique members of `api`, `rest`, `graphql`, `app`, `ui`), with no additional properties. The grammar SHALL ship with a positive fixture that uses both item forms and the `rest` and `graphql` layers, and negative fixtures for an unknown layer, an empty `layers` list, a missing key and an additional key. The grammar cannot express which layers each operation supports; that check stays in the generator's load-time validation.

#### Scenario: The positive fixture validates

- **GIVEN** `aurora-2.0.json` and a fixture whose `excludedOperations` mixes `deleteById`, `{ operation: create, layers: [api, ui] }` and `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the fixture is validated against the schema
- **THEN** validation passes

#### Scenario: An unknown layer fails validation

- **GIVEN** a fixture whose `excludedOperations` contains `{ operation: create, layers: [handler] }`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: A plain-string list stays valid

- **GIVEN** a fixture whose `excludedOperations` contains only plain operation names
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation passes
