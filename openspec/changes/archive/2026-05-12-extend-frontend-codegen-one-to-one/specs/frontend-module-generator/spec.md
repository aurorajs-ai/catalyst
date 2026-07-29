## ADDED Requirements

### Requirement: One-to-one relations projected as GraphQL subfield blocks

The codegen SHALL emit a subfield block (`<navAlias> { id rowId <scalar1> <scalar2> ... }`) inside the `fields` constant of `<module>.graphql.ts` for every property whose `relationship.type` is `one-to-one`, identical in shape to the existing many-to-one block. The block MUST include `id` plus every non-timestamp non-relationship scalar of the related aggregate, in declaration order.

The HasOne navigation variant (`type: relationship` + one-to-one + NO `relationship.field`) emits ONLY the navigation block. No FK scalar is emitted for the property name.

The BelongsTo variant (`type: id` + one-to-one + WITH `relationship.field`) emits the FK scalar (under the property name) AND the navigation block (under `relationship.field`), exactly as many-to-one does today.

Properties carrying a `widget` (e.g., `SELECT`, `SEARCH_SELECT`) are routed through the existing widget-typed relational path and are NOT covered by this requirement.

#### Scenario: HasOne navigation projects subfield block, no scalar leaf

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` with `type: relationship`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthRefreshToken`, NO `relationship.field`, and NO `widget`
- **AND** `OAuthRefreshToken` exposes scalars `id`, `rowId`, `token`, `isRevoked`, `expiresAt` (plus timestamps)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.graphql.ts` `fields` constant contains a block `refreshToken { id rowId token isRevoked expiresAt }`
- **AND** the `fields` constant does NOT contain a bare `refreshToken` scalar leaf
- **AND** the resulting GraphQL document parses and validates against the backend schema (no `ScalarLeafsRule` violation when interpolated into `findByIdQuery` or `updateByIdMutation`)

#### Scenario: BelongsTo one-to-one projects FK scalar plus subfield block

- **GIVEN** an aggregate `OAuthRefreshToken` declares property `accessTokenId` with `type: id`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthAccessToken`, `relationship.field: accessToken`, and NO `widget`
- **WHEN** the frontend module codegen runs for `OAuthRefreshToken`
- **THEN** the generated `<module>.graphql.ts` `fields` constant contains both `accessTokenId` (FK scalar) AND `accessToken { id rowId ... }` (navigation block)
- **AND** the navigation block follows the same subfield-selection rule as many-to-one

### Requirement: One-to-one column emission with null-safe accessor

The codegen SHALL emit a column entry in the `getXxxStandaloneColumns` array of `<module>.columns.ts` for every one-to-one property whose related aggregate has a resolved `front.displayField` (or default display field) and that is NOT carrying a `widget`. The column entry MUST use `accessorFn` with optional chaining against the navigation alias (no dot-path `accessorKey`), MUST set `id` to `<navAlias>.<displayField>`, MUST include a `relation: { association: '<navAlias>' }` hint so `getRelationIncludes` picks it up for Sequelize join inclusion, and MUST mirror the many-to-one column's defaults for `size`, `minSize`, `label`, `sortable`, `filterable`, `exportable`, and `cell`.

#### Scenario: HasOne navigation column uses accessorFn and relation hint

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` (HasOne navigation to `OAuthRefreshToken`, `front.displayField: token` resolved on target)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.columns.ts` contains a column entry whose `accessorFn` is `(row) => row.refreshToken?.token ?? ''`
- **AND** whose `id` is `'refreshToken.token'`
- **AND** whose `relation` is `{ association: 'refreshToken' }`
- **AND** that does NOT use `accessorKey` for this column

#### Scenario: BelongsTo one-to-one column reuses many-to-one branch behavior

- **GIVEN** an aggregate declares a one-to-one property with `relationship.field` set (BelongsTo FK-owning side) and the FK is `nullable: false`
- **WHEN** the frontend module codegen runs
- **THEN** the generated column for the navigation alias matches the many-to-one column emission exactly (same `accessorKey` dot-path, `relation` hint, sizing, and flags)

### Requirement: HasOne navigation excluded from form group, BelongsTo retained

The codegen SHALL exclude HasOne navigation properties (one-to-one without `relationship.field`) from the `signalForm` `FormGroup` declaration in `<module>-form.component.ts`. BelongsTo one-to-one properties (with `relationship.field`) MUST continue to be emitted as FK form controls, identical to many-to-one's existing emission.

#### Scenario: HasOne navigation produces no FormGroup entry

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` (HasOne navigation, NO `relationship.field`, NO `widget`)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>-form.component.ts` `signalForm: FormGroup = this.fb.group({ ... })` declaration does NOT include a `refreshToken` key
- **AND** no input element bound to `formControlName="refreshToken"` is emitted in the form template

#### Scenario: BelongsTo one-to-one produces FK FormGroup entry

- **GIVEN** an aggregate `OAuthRefreshToken` declares property `accessTokenId` (BelongsTo, `type: id`, one-to-one, `relationship.field: accessToken`)
- **WHEN** the frontend module codegen runs for `OAuthRefreshToken`
- **THEN** the generated `signalForm` declaration includes `accessTokenId: [<default>]` (with validators if applicable)
- **AND** the emission matches what many-to-one produces today for an equivalent FK property
