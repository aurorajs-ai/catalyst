## ADDED Requirements

### Requirement: An `additionalApis` entry accepts `excludedLayers`

Each item of a module's `additionalApis` SHALL accept an optional key `excludedLayers`: a non-empty list of layers drawn from the SAME vocabulary as the layer-qualified `excludedOperations` entry — `api`, `rest`, `graphql`, `app` and `ui` — with the same `api` shorthand for `rest` plus `graphql`. For an additional API the layers mean:

- `rest` — the entry's REST controller, and its `@api` barrel entry and module registration.
- `graphql` — the entry's resolver, its `@api` barrel entry and module registration, and its query or mutation field in the module SDL.
- `api` — shorthand that resolves to `rest` plus `graphql`. Listing `api` together with `rest` or `graphql` SHALL resolve to the union, without an error.
- `app` — the entry's `@app` handler and its `@app` barrel entries.
- `ui` — the entry's frontend GraphQL document.

Every additional API has all four resolved layers, so no layer is ever rejected as "a layer the entry does not have". An entry without `excludedLayers` SHALL be emitted in every layer, exactly as before this change. The generator SHALL resolve `excludedLayers` through the same vocabulary and expansion the `excludedOperations` grammar uses — one definition of the layer names and of `api`, read by both — so the two keys cannot drift apart. Nothing derived SHALL be stored on the schema.

The YAML declares; the generator does not infer. Excluding one layer SHALL NOT exclude any other layer of the same entry, nor any layer of another entry or operation, and the generator SHALL NOT reject a combination because it looks incoherent (for example `[app]` alone, which leaves the controller and resolver importing a missing handler, or `[graphql]` without `ui`, which leaves the frontend document pointing at a missing SDL field). Those combinations surface at the consumer's type check and build. `excludedFiles` SHALL keep applying to additional-API files unchanged, on top of `excludedLayers`.

#### Scenario: A REST-only entry keeps its controller and handler

- **GIVEN** a module whose `additionalApis` contains `{ path: iam/user/forgot-password, resolverType: mutation, httpMethod: post, excludedLayers: [graphql, ui] }`
- **WHEN** the module is generated
- **THEN** the entry is excluded from the `graphql` and `ui` layers
- **AND** it is still emitted in the `rest` and `app` layers

#### Scenario: `api` is the shorthand of `rest` and `graphql`

- **GIVEN** two copies of a module, one declaring an additional API with `excludedLayers: [api]` and the other the same entry with `excludedLayers: [rest, graphql]`
- **WHEN** both are generated
- **THEN** the two outputs are byte-identical

#### Scenario: `api` together with `rest` resolves to the union

- **GIVEN** an additional API declaring `excludedLayers: [api, rest]`
- **WHEN** the module is generated
- **THEN** generation completes without an error
- **AND** the entry is excluded from `rest` and `graphql`

#### Scenario: An incoherent but valid combination is generated as declared

- **GIVEN** an additional API declaring `excludedLayers: [app]`
- **WHEN** the module is generated
- **THEN** generation completes without a warning or error about the combination
- **AND** the controller and resolver are emitted while the `@app` handler is not

#### Scenario: `excludedFiles` still applies alongside

- **GIVEN** an additional API with no `excludedLayers` whose resolver file is listed in the module's `excludedFiles`
- **WHEN** the module is generated
- **THEN** the resolver file is not written, exactly as before this change

### Requirement: An invalid `excludedLayers` fails at schema load

The generator SHALL abort at schema load, before any file is written, when an `additionalApis` item declares an `excludedLayers` value that is not a non-empty list of strings, or that lists a layer name outside `api`, `rest`, `graphql`, `app`, `ui`. The error SHALL name the `<bc>/<module>`, the offending additional API (by its `path`) and, for an unknown layer, the valid layer names, in the same style as the `excludedOperations` entry errors.

#### Scenario: An unknown layer name is rejected

- **GIVEN** a module whose additional API `iam/user/forgot-password` declares `excludedLayers: [handler]`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module, the additional API `iam/user/forgot-password`, the unknown layer `handler` and the valid layer names `api`, `rest`, `graphql`, `app` and `ui`
- **AND** no file is written

#### Scenario: An empty list is rejected

- **GIVEN** a module whose additional API declares `excludedLayers: []`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the additional API

#### Scenario: A non-list value is rejected

- **GIVEN** a module whose additional API declares `excludedLayers: graphql`
- **WHEN** the schema is loaded
- **THEN** loading fails with an error naming the module and the additional API

### Requirement: The official grammar accepts `excludedLayers` in the latest version

`excludedLayers` SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository; it is backward-compatible (an optional key), so it goes into the latest version and no new version is opened. The list of layers SHALL be declared once, as a reusable definition, and referenced both by `excludedOperations[].layers` and by `additionalApisDefinition.excludedLayers`, so the two grammars cannot drift: a non-empty list of unique members of `api`, `rest`, `graphql`, `app`, `ui`. Existing YAMLs, including every `excludedOperations` qualified entry, SHALL stay valid. The grammar SHALL ship with a positive fixture that declares `excludedLayers` on an additional API and negative fixtures for an unknown layer, an empty list and a duplicated layer. The schema SHALL keep passing SchemaStore's strict mode.

#### Scenario: The positive fixture validates

- **GIVEN** `aurora-2.0.json` and a fixture whose additional API declares `excludedLayers: [graphql, ui]`
- **WHEN** the fixture is validated against the schema
- **THEN** validation passes

#### Scenario: An unknown layer fails validation

- **GIVEN** a fixture whose additional API declares `excludedLayers: [handler]`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: An empty list fails validation

- **GIVEN** a fixture whose additional API declares `excludedLayers: []`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation fails

#### Scenario: Existing qualified exclusions stay valid

- **GIVEN** the existing positive fixture whose `excludedOperations` mixes plain names and `{ operation, layers }` entries
- **WHEN** it is validated against the updated `aurora-2.0.json`
- **THEN** validation passes
