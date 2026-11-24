# secret-property-type

## Purpose

This capability defines the generator's support for the `secret` property type: its TypeScript / GraphQL / Drizzle / DTO / Swagger / dashboard mappings (all mirroring `varchar`), `PROPERTY_TYPE` enum membership, mocker and width classification, `type: 'secret'` field-schema emission, and the defining security guarantee that a `secret` value never appears on any generated frontend read surface (fragment, list column, or detail/create form field) — while the write side (create/update inputs, DTOs, Drizzle column) stays byte-identical to `varchar`. The read-side masking is enforced at runtime by `aurora-core-back`'s `SecretTypeHandler`, whose `format()` returns `undefined` unconditionally.

## Requirements

### Requirement: `secret` is a recognized property type

The generator SHALL recognize `secret` as a member of the `PropertyType` union and SHALL expose it as `SECRET: 'secret'` in the `PROPERTY_TYPE` enum. A field declared `type: secret` SHALL be processed by every type-keyed mapping without falling through to an unhandled-type path.

#### Scenario: secret field resolves all mappings

- **WHEN** a `*.module.yaml` declares a property with `type: secret`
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

### Requirement: The generated SDL output field of a masked property is nullable

The generated SDL SHALL declare the OUTPUT field of a masked-on-read property (`secret` or `password`) as nullable regardless of the aggregate's declared `nullable`, because `@Format` masks the value to `undefined` on every declared read and a non-null output field makes GraphQL null the WHOLE record with a non-null violation instead of returning the other fields. The template already applies exactly this forced-nullable rule for a second cause — an `isI18n` property under the `table` strategy, whose LEFT JOIN can legitimately produce no value — so this extends an existing precedent rather than introducing a mechanism. The workaround it replaces is hand-patching, already paid three times: `IamUser.password` in `backend/src/@api/iam/user/graphql/iam-user.graphql`, and both `o-auth` token fields patched by `mask-oauth-token-columns`.

The forcing SHALL apply to the OUTPUT type only. `Create*Input` and `Update*Input` keep the aggregate's declared nullability, because masking is a read contract and a masked value is still required on write. The predicate SHALL be the declared type, the same one that already excludes the property from the frontend fragment and columns — not a new flag and not a new YAML key. The emitted field's docstring SHALL carry the reason, so a reader of the SDL learns why it is nullable without reading the generator.

#### Scenario: A non-nullable secret property emits a nullable output field

- **GIVEN** an aggregate declaring a property of type `secret` with `nullable: false`
- **WHEN** the backend module codegen runs
- **THEN** the emitted SDL's output type declares that field without the non-null marker
- **AND** the field's docstring states that it is always masked on read

#### Scenario: The write contract keeps the declared nullability

- **GIVEN** the same aggregate
- **WHEN** the backend module codegen runs
- **THEN** the emitted `Create*Input` still declares that field non-null

#### Scenario: A non-masked property is untouched

- **GIVEN** an aggregate declaring a non-nullable `varchar` property
- **WHEN** the backend module codegen runs
- **THEN** the emitted output field still carries the non-null marker

### Requirement: `getRaw` is refused on an aggregate declaring a masked property, and carries `@Format` everywhere else

Generation SHALL abort — before any file is written, naming the `<bc>/<module>`, the offending property and the remedy — when an aggregate declares a `secret` or `password` property and does NOT exclude `getRaw` via `excludedOperations`. `getRaw` executes caller-supplied SQL, and record formatting masks a field only when the OUTPUT row key literally equals the declared property name, so `SELECT token AS t` walks straight past any decorator. This is the same alias class `masked-property-query-guard` closed for the Query DSL by rejecting the reference, and it cannot be closed that way for raw SQL because the generator does not parse the caller's statement. Refusing the operation is therefore the only decidable guarantee for THIS aggregate's generated surface, and it closes residual 1 of `BR-OAUTH-ACCESSTOKEN-002`, which names the generation contract as the only place this can be closed. **The refusal is per-aggregate; `getRaw` is not.** It executes SQL scoped to the connection, so a `getRaw` left enabled on any OTHER module can still join or subquery into a masked table's underlying columns. This requirement therefore closes the generated-surface path for aggregates that declare a masked property; it is NOT a database-wide guarantee that no `getRaw` anywhere can read a masked column.

For every other aggregate the `getRaw` handler template SHALL emit `@Format(<Aggregate>FieldSchema)`, so it stops being the single read handler in the module without it — the sibling `get` handler has carried the decorator all along. The decorator is consistency, not the guarantee: it is emitted because its absence is an unexplained asymmetry, while the refusal above is what actually protects the value. Measured, the refusal breaks nothing in this repository: all four aggregates declaring a masked property already list `getRaw` under `excludedOperations`. It IS breaking for an external schema in that state and SHALL be flagged as such in the CLI changelog.

#### Scenario: A masked aggregate that exposes getRaw fails generation

- **GIVEN** an aggregate declaring a property of type `secret` whose `excludedOperations` does not include `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names the `<bc>/<module>`, the offending property, and the remedy (exclude `getRaw`, or drop the masked declaration)

#### Scenario: A masked aggregate that excludes getRaw generates normally

- **GIVEN** an aggregate declaring a property of type `secret` whose `excludedOperations` includes `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** generation completes and no `getRaw` handler is emitted

#### Scenario: A non-masked aggregate emits getRaw with the format decorator

- **GIVEN** an aggregate declaring no `secret` and no `password` property, and not excluding `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** the emitted `getRaw` handler declares `@Format(<Aggregate>FieldSchema)`

### Requirement: A masked property declaring `isI18n: true` under the embedded strategy fails generation

Generation SHALL abort — before any file is written, naming the `<bc>/<module>`, the offending property and the remedy — when an aggregate declares a `secret` or `password` property with `isI18n: true` and the module's `i18nStrategy` is `'embedded'` (the default when unset). The embedded i18n strategy re-types the field-schema entry to `jsonb` for the per-locale map, discarding the declared masked type before it ever reaches the `FieldSchema` the masking check reads — the property is then registered and emitted completely unmasked, in every locale. This is the same guarantee as the `getRaw` requirement above, closed for a different combinator: what a module declares masked, it must type and register as masked, regardless of which other declared capability (`getRaw`, `isI18n`) would otherwise erase that type.

`i18nStrategy: 'table'` is unaffected: there the field stays a plain scalar column, validated against its declared type, exactly like a non-i18n masked property, so no refusal applies. The same check SHALL run over every many-to-many pivot's own properties, since a pivot emits a full module with its own `aggregateProperties`. Measured, the refusal breaks nothing in this repository: a sweep of all 77 `blueprint/**/*.module.yaml` module documents (own properties and every pivot's properties) found zero properties declaring both `isI18n: true` and a masked type. It IS breaking for an external schema in that state and SHALL be flagged as such in the CLI changelog.

#### Scenario: A masked property under the embedded i18n strategy fails generation

- **GIVEN** an aggregate declaring a property of type `secret` with `isI18n: true`, and no `i18nStrategy` set (or set to `'embedded'`)
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names the `<bc>/<module>`, the offending property, and the remedy (drop `isI18n`, or set `i18nStrategy: 'table'`)

#### Scenario: The same combination under the table i18n strategy generates normally

- **GIVEN** an aggregate declaring a property of type `secret` with `isI18n: true` and `i18nStrategy: 'table'`
- **WHEN** the backend module codegen runs
- **THEN** generation completes normally

#### Scenario: A many-to-many pivot with the same combination also fails generation

- **GIVEN** an aggregate declaring a many-to-many relationship whose pivot's own `aggregateProperties` includes a property of type `password` with `isI18n: true`
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file, naming the pivot's own `<bc>/<module>` and the offending property
