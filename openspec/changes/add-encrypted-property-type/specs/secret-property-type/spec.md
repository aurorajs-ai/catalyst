## MODIFIED Requirements

### Requirement: The generated SDL output field of a masked property is nullable

The generated SDL SHALL declare the OUTPUT field of a masked-on-read property (`secret`, `password` or `encrypted`) as nullable regardless of the aggregate's declared `nullable`, because `@Format` masks the value to `undefined` on every declared read and a non-null output field makes GraphQL null the WHOLE record with a non-null violation instead of returning the other fields. The template already applies exactly this forced-nullable rule for a second cause — an `isI18n` property under the `table` strategy, whose LEFT JOIN can legitimately produce no value — so this extends an existing precedent rather than introducing a mechanism. The workaround it replaces is hand-patching, already paid three times: `IamUser.password` in `backend/src/@api/iam/user/graphql/iam-user.graphql`, and both `o-auth` token fields patched by `mask-oauth-token-columns`.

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

#### Scenario: A non-nullable encrypted property emits a nullable output field

- **GIVEN** an aggregate declaring a property of type `encrypted` with `nullable: false`
- **WHEN** the backend module codegen runs
- **THEN** the emitted SDL's output type declares that field without the non-null marker
- **AND** the emitted `Create*Input` still declares that field non-null

### Requirement: `getRaw` is refused on an aggregate declaring a masked property, and carries `@Format` everywhere else

Generation SHALL abort — before any file is written, naming the `<bc>/<module>`, the offending property and the remedy — when an aggregate declares a `secret`, `password` or `encrypted` property and does NOT exclude `getRaw` via `excludedOperations`. `getRaw` executes caller-supplied SQL, and record formatting masks a field only when the OUTPUT row key literally equals the declared property name, so `SELECT token AS t` walks straight past any decorator. This is the same alias class `masked-property-query-guard` closed for the Query DSL by rejecting the reference, and it cannot be closed that way for raw SQL because the generator does not parse the caller's statement. Refusing the operation is therefore the only decidable guarantee for THIS aggregate's generated surface, and it closes residual 1 of `BR-OAUTH-ACCESSTOKEN-002`, which names the generation contract as the only place this can be closed. **The refusal is per-aggregate; `getRaw` is not.** It executes SQL scoped to the connection, so a `getRaw` left enabled on any OTHER module can still join or subquery into a masked table's underlying columns. This requirement therefore closes the generated-surface path for aggregates that declare a masked property; it is NOT a database-wide guarantee that no `getRaw` anywhere can read a masked column.

For every other aggregate the `getRaw` handler template SHALL emit `@Format(<Aggregate>FieldSchema)`, so it stops being the single read handler in the module without it — the sibling `get` handler has carried the decorator all along. The decorator is consistency, not the guarantee: it is emitted because its absence is an unexplained asymmetry, while the refusal above is what actually protects the value. Measured, the refusal breaks nothing in this repository: all four aggregates declaring a masked property already list `getRaw` under `excludedOperations`. It IS breaking for an external schema in that state and SHALL be flagged as such in the CLI changelog.

#### Scenario: A masked aggregate that exposes getRaw fails generation

- **GIVEN** an aggregate declaring a property of type `secret` whose `excludedOperations` does not include `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names the `<bc>/<module>`, the offending property, and the remedy (exclude `getRaw`, or drop the masked declaration)

#### Scenario: An encrypted aggregate that exposes getRaw fails generation

- **GIVEN** an aggregate declaring a property of type `encrypted` whose `excludedOperations` does not include `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file, naming the offending property

#### Scenario: A masked aggregate that excludes getRaw generates normally

- **GIVEN** an aggregate declaring a property of type `secret` whose `excludedOperations` includes `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** generation completes and no `getRaw` handler is emitted

#### Scenario: A non-masked aggregate emits getRaw with the format decorator

- **GIVEN** an aggregate declaring no `secret` and no `password` property, and not excluding `getRaw`
- **WHEN** the backend module codegen runs
- **THEN** the emitted `getRaw` handler declares `@Format(<Aggregate>FieldSchema)`

### Requirement: A masked property declaring `isI18n: true` under the embedded strategy fails generation

Generation SHALL abort — before any file is written, naming the `<bc>/<module>`, the offending property and the remedy — when an aggregate declares a `secret`, `password` or `encrypted` property with `isI18n: true` and the module's `i18nStrategy` is `'embedded'` (the default when unset). The embedded i18n strategy re-types the field-schema entry to `jsonb` for the per-locale map, discarding the declared masked type before it ever reaches the `FieldSchema` the masking check reads — the property is then registered and emitted completely unmasked, in every locale. For `encrypted` the loss is double: the re-typed entry is neither masked nor encrypted. This is the same guarantee as the `getRaw` requirement above, closed for a different combinator: what a module declares masked, it must type and register as masked, regardless of which other declared capability (`getRaw`, `isI18n`) would otherwise erase that type.

`i18nStrategy: 'table'` is unaffected: there the field stays a plain scalar column, validated against its declared type, exactly like a non-i18n masked property, so no refusal applies. The same check SHALL run over every many-to-many pivot's own properties, since a pivot emits a full module with its own `aggregateProperties`. Measured, the refusal breaks nothing in this repository: a sweep of all 77 `blueprint/**/*.module.yaml` module documents (own properties and every pivot's properties) found zero properties declaring both `isI18n: true` and a masked type. It IS breaking for an external schema in that state and SHALL be flagged as such in the CLI changelog.

#### Scenario: A masked property under the embedded i18n strategy fails generation

- **GIVEN** an aggregate declaring a property of type `secret` with `isI18n: true`, and no `i18nStrategy` set (or set to `'embedded'`)
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names the `<bc>/<module>`, the offending property, and the remedy (drop `isI18n`, or set `i18nStrategy: 'table'`)

#### Scenario: An encrypted property under the embedded i18n strategy fails generation

- **GIVEN** an aggregate declaring a property of type `encrypted` with `isI18n: true`, and no `i18nStrategy` set
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file, naming the offending property

#### Scenario: The same combination under the table i18n strategy generates normally

- **GIVEN** an aggregate declaring a property of type `secret` with `isI18n: true` and `i18nStrategy: 'table'`
- **WHEN** the backend module codegen runs
- **THEN** generation completes normally

#### Scenario: A many-to-many pivot with the same combination also fails generation

- **GIVEN** an aggregate declaring a many-to-many relationship whose pivot's own `aggregateProperties` includes a property of type `password` with `isI18n: true`
- **WHEN** the backend module codegen runs
- **THEN** generation aborts before writing any file, naming the pivot's own `<bc>/<module>` and the offending property
