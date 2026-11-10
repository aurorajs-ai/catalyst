## REMOVED Requirements

### Requirement: Recognized property types are backed by a core-back handler

**Reason**: The requirement fixed `encrypted` as the example of a type the generator must NOT recognize, because it had no runtime handler. `add-encrypted-property-type` gives `encrypted` a core-back handler that encrypts on write and masks on read, so its three scenarios (absent from the vocabulary, rejected by the JSON schema, no residual reference) are now false.
**Migration**: Replaced by "Every recognized property type, `encrypted` included, is backed by a core-back handler", which keeps the backed-by-a-handler invariant and inverts only the `encrypted` membership.

### Requirement: Unrecognized property types fail fast at schema load time, before any file is generated

**Reason**: Its scenario "the retired `encrypted` type receives a specific remedy" is false once `encrypted` is a recognized type.
**Migration**: Replaced by "Unrecognized property types fail fast at load time with an actionable error", which carries the same load-time rejection contract and scenarios without the `encrypted` remedy.

## ADDED Requirements

### Requirement: Every recognized property type, `encrypted` included, is backed by a core-back handler

Every property `type` the generator recognizes — that it will resolve through its type-keyed maps and emit into a `*.field-schema.ts` entry for `aurora-core-back`'s `typeHandlers` registry — MUST be backed by a registered runtime handler. `encrypted` is recognized and backed by the `encrypted` type handler (see `schema-pipeline`): it is a member of the `PropertyType` union, of every type-keyed map in `config.ts` (`JAVASCRIPT_TYPES`, `JAVASCRIPT_MODEL_TYPES`, `SWAGGER_TYPES`, `GRAPHQL_TYPES`, `DASHBOARD_COLUMN_TYPES`, `UNACCENT_MAP`, `QUOTATION_TYPES`, `DRIZZLE_COLUMNS`, `DTO_TYPES`), of the `PROPERTY_TYPE` enum, and of the mocker. This is not the handler-less `encrypted` retired by `2026-07-26-retire-encrypted-type-and-fail-fast-unknown-types`: that one stored plaintext; this one has a handler that encrypts on write and masks on read.

#### Scenario: `encrypted` is a member of the property-type vocabulary

- **WHEN** the generator's `PropertyType` union and its type-keyed maps are inspected
- **THEN** each of them SHALL contain an `encrypted` entry
- **AND** the `PROPERTY_TYPE` enum SHALL expose an `ENCRYPTED` constant
- **AND** core-back's `typeHandlers` registry SHALL hold an `encrypted` entry

#### Scenario: a YAML declaring `type: encrypted` validates and generates

- **WHEN** a `*.module.yaml` declares a property with `type: encrypted`
- **THEN** validation against `aurora-2.0.json` SHALL succeed
- **AND** the generator SHALL emit the module for that schema

### Requirement: Unrecognized property types fail fast at load time with an actionable error

`loadSchema` SHALL reject a `*.module.yaml` declaring any `aggregateProperties[].type` that is not a member of the recognized property-type vocabulary — including an array property's `arrayOptions.type`, and a type nested inside a many-to-many relationship's `pivot.aggregateProperties`. The rejection MUST happen before `loadSchema` returns (i.e. before `addDefaults` completes and before any generator handler writes a file), and the error MUST be actionable: it MUST name the offending `<boundedContextName>/<moduleName>.<propertyName>`, the received type, and the full list of valid types. No type-specific remedy is carried for `encrypted`, which is a recognized type.

#### Scenario: an invented property type is rejected at load time with an actionable error

- **WHEN** a `*.module.yaml` declares a property with a `type` that is not in the recognized vocabulary
- **THEN** `loadSchema` SHALL throw before returning the schema
- **AND** the error message SHALL include the bounded-context/module/property path, the received type, and the list of valid types
- **AND** the error SHALL NOT be an inactionable low-level `TypeError` such as "is not a function"

#### Scenario: an `encrypted` property loads without error

- **WHEN** a property declares `type: encrypted`
- **THEN** `loadSchema` SHALL return the schema without throwing

#### Scenario: an unrecognized type nested inside a many-to-many pivot is also rejected

- **WHEN** a many-to-many relationship's `pivot.aggregateProperties` contains a property whose `type` is not recognized
- **THEN** `loadSchema` SHALL throw the same actionable error, scoped to the pivot's own bounded context and module name

#### Scenario: an unrecognized array element type is rejected

- **WHEN** a property has `type: array` and its `arrayOptions.type` is not a recognized type
- **THEN** `loadSchema` SHALL throw the same actionable error
