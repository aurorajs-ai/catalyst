## ADDED Requirements

### Requirement: Recognized property types are backed by a core-back handler

Every property `type` the generator recognizes — that it will resolve through its type-keyed maps and emit into a `*.field-schema.ts` entry for `aurora-core-back`'s `typeHandlers` registry — MUST be backed by a registered runtime handler. The generator SHALL NOT recognize `encrypted`: it is absent from the `PropertyType` union, from every type-keyed map in `config.ts` (`JAVASCRIPT_TYPES`, `JAVASCRIPT_MODEL_TYPES`, `SWAGGER_TYPES`, `GRAPHQL_TYPES`, `DASHBOARD_COLUMN_TYPES`, `UNACCENT_MAP`, `QUOTATION_TYPES`, `DRIZZLE_COLUMNS`, `DTO_TYPES`), from the `PROPERTY_TYPE` enum, and from the mocker. A `type: encrypted` declaration SHALL be rejected upstream by `aurora-json-schema` validation before generation is reached.

#### Scenario: `encrypted` is not a member of the property-type vocabulary

- **WHEN** the generator's `PropertyType` union and its type-keyed maps are inspected
- **THEN** none of them SHALL contain an `encrypted` entry
- **AND** the `PROPERTY_TYPE` enum SHALL NOT expose an `ENCRYPTED` constant

#### Scenario: a YAML declaring `type: encrypted` fails validation

- **WHEN** a `*.aurora.yaml` declares a property with `type: encrypted`
- **THEN** validation against `aurora-2.0.json` SHALL fail because `encrypted` is not in the `type` enum
- **AND** generation SHALL NOT proceed to emit a module for that schema

#### Scenario: retirement leaves no residual reference

- **WHEN** the generator source tree (`src/generator/**`) is searched for `encrypted` as a property type
- **THEN** no type-keyed map, union member, enum constant, or mocker case SHALL reference it
- **AND** the only remaining `encrypted` strings SHALL be unrelated (SOPS `.env` prose in `src/deploy/**`)

### Requirement: Unrecognized property types fail fast at schema load time, before any file is generated

`loadSchema` SHALL reject a `*.aurora.yaml` declaring any `aggregateProperties[].type` that is not a member of the recognized property-type vocabulary — including an array property's `arrayOptions.type`, and a type nested inside a many-to-many relationship's `pivot.aggregateProperties`. The rejection MUST happen before `loadSchema` returns (i.e. before `addDefaults` completes and before any generator handler writes a file), and the error MUST be actionable: it MUST name the offending `<boundedContextName>/<moduleName>.<propertyName>`, the received type, and the full list of valid types.

#### Scenario: an invented property type is rejected at load time with an actionable error

- **WHEN** a `*.aurora.yaml` declares a property with a `type` that is not in the recognized vocabulary
- **THEN** `loadSchema` SHALL throw before returning the schema
- **AND** the error message SHALL include the bounded-context/module/property path, the received type, and the list of valid types
- **AND** the error SHALL NOT be an inactionable low-level `TypeError` such as "is not a function"

#### Scenario: the retired `encrypted` type receives a specific remedy

- **WHEN** a property declares `type: encrypted`
- **THEN** the load-time error SHALL additionally state that `encrypted` was retired and recommend `varchar` (same storage, plaintext) or `secret` (masked-on-read) depending on intent

#### Scenario: an unrecognized type nested inside a many-to-many pivot is also rejected

- **WHEN** a many-to-many relationship's `pivot.aggregateProperties` contains a property whose `type` is not recognized
- **THEN** `loadSchema` SHALL throw the same actionable error, scoped to the pivot's own bounded context and module name

#### Scenario: an unrecognized array element type is rejected

- **WHEN** a property has `type: array` and its `arrayOptions.type` is not a recognized type
- **THEN** `loadSchema` SHALL throw the same actionable error
