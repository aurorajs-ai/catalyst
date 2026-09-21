## MODIFIED Requirements

### Requirement: A masked property is not referenceable from a query statement

The system MUST reject a query statement that references a property whose declared type is `secret`,
`password` or `encrypted`, on any of the three reference blocks: `where` (as a predicate key at any
depth), `order` (as an `OrderClause.field`), and `aggregation` (as an `AggregationBlock.fields[].field`
or as a `groupBy[]` entry). Rejection is evaluated on the FULLY MERGED statement — the caller's
`queryStatement` combined with the handler's `constraint` — so a masked reference cannot be smuggled
in through either one alone.

An `encrypted` property is covered on the same terms as the other two masked types. A predicate on
its stored ciphertext is meaningless as a filter, but it still discloses the stored value's shape
through a prefix oracle and routes the column past `@Format` through an aggregation alias, so it is
rejected rather than allowed.

The `as` alias of an aggregation field is NOT the subject of the check: aliasing an unmasked column
to the NAME of a masked property discloses nothing. The check is on `field`, which is what selects
the stored column. This closes the five vectors recorded as residual exposure in
`BR-OAUTH-ACCESSTOKEN-001` (its case rows 7-11).

#### Scenario: Aggregation alias onto a masked field is rejected

- **GIVEN** a caller holding only the module read permission for `o-auth/access-token`
- **WHEN** the caller requests an aggregation with `{ fn: 'max', field: 'token', as: 'name' }` and selects the alias
- **THEN** the request SHALL be rejected
- **AND** no response field SHALL carry the stored `token` value

#### Scenario: The untyped paginate row cannot carry a masked value

- **GIVEN** the same caller
- **WHEN** the caller issues `paginate` with the same aggregation under any alias, whose rows are an untyped JSON shape
- **THEN** the request SHALL be rejected

#### Scenario: The REST read surface is rejected on the same terms

- **GIVEN** the same caller
- **WHEN** the caller posts the same aggregation to the module's REST `.../get` endpoint with an arbitrary `as` key
- **THEN** the request SHALL be rejected with the same status and body as the GraphQL path

#### Scenario: A where predicate on a masked property is rejected, closing the prefix oracle

- **GIVEN** the same caller
- **WHEN** the caller filters with `where: { token: { iLike: 'sentin%' } }`
- **THEN** the request SHALL be rejected
- **AND** the response SHALL NOT differ between a correct and an incorrect prefix

#### Scenario: An order clause on a masked property is rejected

- **WHEN** a caller sorts with `order: [{ field: 'token' }]`
- **THEN** the request SHALL be rejected

#### Scenario: A groupBy on a masked property is rejected

- **WHEN** a caller requests `aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['token'] }`
- **THEN** the request SHALL be rejected

#### Scenario: An alias named after a masked property is allowed

- **WHEN** a caller requests `{ fn: 'max', field: 'id', as: 'token' }`
- **THEN** the request SHALL succeed
- **AND** the aliased value SHALL be the aggregate of `id`, never the stored `token`

#### Scenario: An encrypted property is rejected in where, order and aggregation

- **GIVEN** a registered aggregate whose field schema declares `{ name: 'mailboxPassword', type: 'encrypted' }`
- **WHEN** a query statement on that aggregate references `mailboxPassword` in a `where` predicate, in an `order` clause, in an aggregation `field`, or in a `groupBy` entry
- **THEN** each request SHALL be rejected with the same 403 body a `secret` reference produces
