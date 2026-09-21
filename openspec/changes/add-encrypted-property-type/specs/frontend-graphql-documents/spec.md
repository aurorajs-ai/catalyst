## RENAMED Requirements

- FROM: `### Requirement: masked-on-read scalars (`secret` and `password`) are excluded from the aggregate fragment`
- TO: `### Requirement: masked-on-read scalars (`secret`, `password` and `encrypted`) are excluded from the aggregate fragment`

## MODIFIED Requirements

### Requirement: masked-on-read scalars (`secret`, `password` and `encrypted`) are excluded from the aggregate fragment

The `<Aggregate>Fields` GraphQL fragment MUST NOT select any `secret`-typed, `password`-typed or `encrypted`-typed scalar, whether the property belongs directly to the fragment's aggregate or to a related aggregate reached through a nested relation sub-selection (many-to-many, many-to-one, or one-to-one nav block). All three types are masked to `undefined` on every read (`secret` by design, `password` by `BR-OAUTH-APPLICATION-001`'s hash-and-mask, `encrypted` because its stored ciphertext is recoverable only server-side), so selecting any of them would either fail GraphQL validation or fetch a field that is guaranteed null; all three are dropped from the selection entirely. The exclusion is a dedicated masked-read guard (`isMaskedReadProperty`: `secret`, `password` or `encrypted`) applied at the fragment's per-property emission point, independent of the existing `isAllowProperty` gate so that backend write inputs are unaffected. This requirement's `password` coverage is a scope extension approved by the user during implementation (design.md D10) — it broadens the fragment omission introduced for `secret` to the pre-existing `password` type, which shares the same read-side guarantee. The `encrypted` coverage is added by `add-encrypted-property-type`, which shares that same guarantee.

#### Scenario: own secret scalar not selected

- **WHEN** the fragment is emitted for an aggregate that declares a `secret` property
- **THEN** the emitted `fragment <Aggregate>Fields` SHALL NOT contain a selection for that field

#### Scenario: own password scalar not selected

- **WHEN** the fragment is emitted for an aggregate that declares a `password` property
- **THEN** the emitted `fragment <Aggregate>Fields` SHALL NOT contain a selection for that field

#### Scenario: own encrypted scalar not selected

- **WHEN** the fragment is emitted for an aggregate that declares an `encrypted` property
- **THEN** the emitted `fragment <Aggregate>Fields` SHALL NOT contain a selection for that field

#### Scenario: related aggregate's secret not selected in nested block

- **WHEN** the fragment eager-selects a related aggregate that declares a `secret` property
- **THEN** the nested relation sub-selection SHALL NOT contain a selection for that related `secret` field

#### Scenario: related aggregate's password not selected in nested block

- **WHEN** the fragment eager-selects a related aggregate that declares a `password` property
- **THEN** the nested relation sub-selection SHALL NOT contain a selection for that related `password` field

#### Scenario: related aggregate's encrypted not selected in nested block

- **WHEN** the fragment eager-selects a related aggregate that declares an `encrypted` property
- **THEN** the nested relation sub-selection SHALL NOT contain a selection for that related `encrypted` field

#### Scenario: no read document requests a secret or password field

- **WHEN** any object-body read operation (`getQuery`, `findByIdQuery`, `findQuery`, and additionalApi queries) spreads `...<Aggregate>Fields`
- **THEN** none of those documents SHALL request a `secret`-typed or `password`-typed field, since the fragment they spread never selects either

#### Scenario: no read document requests an encrypted field

- **WHEN** any object-body read operation spreads `...<Aggregate>Fields` for an aggregate that declares, or eager-selects a relation that declares, an `encrypted` property
- **THEN** none of those documents SHALL request the `encrypted` field
