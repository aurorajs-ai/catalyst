# secret-property-type

## Purpose

This capability defines the generator's support for the `secret` property type: its TypeScript / GraphQL / Drizzle / DTO / Swagger / dashboard mappings (all mirroring `varchar`), `PROPERTY_TYPE` enum membership, mocker and width classification, `type: 'secret'` field-schema emission, and the defining security guarantee that a `secret` value never appears on any generated frontend read surface (fragment, list column, or detail/create form field) — while the write side (create/update inputs, DTOs, Drizzle column) stays byte-identical to `varchar`. The read-side masking is enforced at runtime by `aurora-core-back`'s `SecretTypeHandler`, whose `format()` returns `undefined` unconditionally.

## Requirements

### Requirement: `secret` is a recognized property type

The generator SHALL recognize `secret` as a member of the `PropertyType` union and SHALL expose it as `SECRET: 'secret'` in the `PROPERTY_TYPE` enum. A field declared `type: secret` SHALL be processed by every type-keyed mapping without falling through to an unhandled-type path.

#### Scenario: secret field resolves all mappings

- **WHEN** a `*.aurora.yaml` declares a property with `type: secret`
- **THEN** the generator SHALL resolve a TypeScript type, a GraphQL scalar, a Swagger type, a DTO type, a Drizzle column, a dashboard column type, a quotation flag, an unaccent flag, a width classification, and a pick-model default for it
- **AND** no facet SHALL be left undefined or routed through an unknown-type default

### Requirement: `secret` maps to a plain string column identical to `varchar`

A `secret` property SHALL map to TypeScript `string` (both `JAVASCRIPT_TYPES` and `JAVASCRIPT_MODEL_TYPES`), GraphQL scalar `GraphQLString`, Swagger `String`, DTO `string`, a Drizzle `varchar` column with the `DEFAULT_TYPE_LENGTH.varchar` fallback, and dashboard column `STRING`. Its `QUOTATION_TYPES` value SHALL be `true` and its `UNACCENT_MAP` value SHALL be `false`. The write-side artifacts (SDL create/update inputs, DTOs, Drizzle column) for a `secret` field SHALL be byte-identical to those of a `varchar` field of the same `maxLength`.

#### Scenario: Backend mappings for secret mirror varchar

- **WHEN** the generator emits backend artifacts for a `secret` property
- **THEN** the entity/model TypeScript type SHALL be `string`
- **AND** the GraphQL scalar SHALL be `GraphQLString` and the DTO type SHALL be `string` and the Swagger type SHALL be `String`
- **AND** the Drizzle column SHALL be a `varchar` column with the same length a `varchar` property would emit

#### Scenario: Writing a secret over the API stays allowed

- **WHEN** a create or update input is emitted for an aggregate carrying a `secret` property
- **THEN** the `secret` field SHALL appear in the write input exactly as a `varchar` field would
- **AND** no read-side masking SHALL alter the write path

### Requirement: generated field-schema emits `type: 'secret'`

The generated `*.field-schema.ts` for an aggregate with a `secret` property SHALL emit a scalar entry whose `type` is the string `'secret'`, verbatim from the YAML, so the `@aurorajs.dev/core-back` type-handler registry resolves the secret handler at runtime.

#### Scenario: field-schema entry carries the secret type

- **WHEN** the generator emits the `*.field-schema.ts` for an aggregate declaring `type: secret`
- **THEN** the corresponding `FieldSchema` entry SHALL be `{ name: '<field>', type: 'secret', ... }`
- **AND** its `nullable` and `maxLength` SHALL be emitted the same way a `varchar` entry would

### Requirement: a `secret` value never appears on any generated frontend read surface

A `secret`-typed property MUST NOT be emitted into any generated frontend read surface: not the `<Aggregate>Fields` GraphQL fragment, not a list column, and not a detail or create/edit form field. The omission SHALL apply both when the `secret` is a direct property of the rendered aggregate and when it belongs to a related aggregate reached through the fragment's nested relation sub-selections. (Scope note, design.md D10: the fragment and list-column mechanics that enforce this for `secret` are shared with the pre-existing `password` type via `isMaskedReadProperty` — see `frontend-graphql-documents` and `frontend-module-generator` for the `password` scenarios. `secret`'s own exclusion additionally covers the FORM surface, which `password` deliberately keeps — that asymmetry is documented on those two capabilities, not here, since it does not change any `secret`-specific guarantee.)

#### Scenario: secret omitted from fragment, columns, and form

- **WHEN** the generator emits frontend artifacts for an aggregate with a `secret` property
- **THEN** the `<Aggregate>Fields` fragment SHALL NOT select the `secret` field
- **AND** the generated columns file SHALL NOT emit a column for the `secret` field
- **AND** the generated detail/create form SHALL NOT emit a control for the `secret` field

#### Scenario: secret on a related aggregate is omitted from the parent fragment

- **WHEN** an aggregate's fragment eager-selects a related aggregate that itself declares a `secret` property
- **THEN** the nested relation sub-selection SHALL NOT include the related `secret` field

### Requirement: server-side reads bypass masking; masking recurses through relations

The read-side masking SHALL be enforced by the `secret` type handler's `format` returning `undefined`, applied through the `@Format` / `@ApplySchema` / `@Sanitize` decorators and recursed through `relation` entries by the schema-pipeline. A server-side flow reading the entity directly from the repository (bypassing `@Format`) SHALL still observe the raw stored value.

Reading the raw value stays unconditional. **Querying BY the property does not.** A repository read
whose statement REFERENCES a `secret` or `password` property — in `where`, in `order`, or in
`aggregation` — SHALL be rejected unless that call declares an explicit exemption naming the exact
property, per the `masked-property-query-guard` capability. Being server-side code is not itself
sufficient authorization: the exemption is declared per call, carries a written reason, and is
constructible only through the framework's single dedicated factory so the trusted call sites stay
greppable and auditable. A server-side flow that only needs to read the value after locating the row
by another column (an identifier, a username, a client code) needs no exemption and is unaffected.

#### Scenario: nested user secret is masked on a related read

- **WHEN** a handler eager-loads a relation whose target aggregate carries a `secret` property (e.g. `account.user`)
- **THEN** the nested `secret` field SHALL be absent (`undefined`) in the formatted response

#### Scenario: repository read returns the raw secret

- **WHEN** a server-side service reads the entity through the repository without a `@Format`-decorated handler
- **THEN** the raw stored `secret` value SHALL be readable for downstream computation (e.g. TOTP HMAC)

#### Scenario: a server-side filter on a secret property needs a declared exemption

- **WHEN** a server-side service filters a repository read by a `secret` or `password` property without declaring an exemption
- **THEN** the read SHALL be rejected
- **AND** the same read with an exemption naming that property SHALL succeed and resolve the exact row

#### Scenario: locating a row by another column then reading the raw value is unaffected

- **WHEN** a server-side service locates a row by a non-masked column and then reads the masked value from the returned row
- **THEN** no exemption SHALL be required
- **AND** the raw stored value SHALL be readable
