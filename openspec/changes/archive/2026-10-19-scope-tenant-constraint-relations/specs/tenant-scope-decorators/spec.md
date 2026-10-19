## ADDED Requirements

### Requirement: A tenant-scoped read rejects every relation path the aggregate does not declare traversable

On every operation that carries the tenant read scope, the server SHALL inspect every query input the
caller controls before any data is read: the query statement, the client `constraint`, and the aggregated
field argument of `sum`, `max` and `min`. Any path in them that crosses a relation SHALL be rejected
unless the aggregate declares that relation traversable in a tenant-scoped read. Nothing is declared by
default, so a tenant-scoped aggregate that declares nothing rejects every relation.

The check SHALL cover every surface where a relation can appear: a relation key inside `where` (also
nested under `and`, `or` and `not`), the `relations` block (including the `where`, `order` and nested
`relations` of a relation node), a dotted `order` path, a dotted `aggregation` field or `groupBy` entry,
and the dotted aggregated field argument. It SHALL apply identically to reads and to the writes that
carry the tenant read scope (`update`, `update-by-id`, `delete`, `delete-by-id`), over REST and GraphQL.

The relation itself is not tenant-scoped by this mechanism: declaring it traversable is the developer's
decision, per the YAML-declares rule, and the root tenant predicate keeps applying to the root rows.

#### Scenario: A relation filter inside where is rejected when undeclared

- **GIVEN** a tenant-scoped aggregate that declares no traversable relation
- **WHEN** a caller sends `where: { legalEntity: { name: { eq: 'x' } } }` in the query statement
- **THEN** the request SHALL be rejected as a bad request
- **AND** no data SHALL be read and no `total` or `count` SHALL be returned

#### Scenario: A relation filter nested under a logical operator is rejected

- **WHEN** the same undeclared relation key appears under `and`, `or` or `not` of the query statement
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: An undeclared relation in the relations block is rejected

- **WHEN** a caller sends `relations: { legalEntity: true }` for an undeclared relation
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A dotted order path through an undeclared relation is rejected

- **WHEN** a caller sends `order: [{ field: 'legalEntity.name', dir: 'asc' }]` for an undeclared relation
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A dotted aggregation path through an undeclared relation is rejected

- **WHEN** a caller sends an `aggregation` whose `fields[].field` or `groupBy` entry is a dotted path
  through an undeclared relation
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: The aggregated field argument of sum, max or min is checked

- **WHEN** a caller invokes `sum`, `max` or `min` with a field argument that is a dotted path through an
  undeclared relation
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: The client constraint is checked like the query statement

- **WHEN** any of the shapes above arrives in the client `constraint` instead of the query statement
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A write carrying the tenant read scope is checked

- **WHEN** a caller sends an undeclared relation path in the query or `constraint` of `update`,
  `update-by-id`, `delete` or `delete-by-id`
- **THEN** the request SHALL be rejected as a bad request and SHALL NOT disclose whether a matching row
  exists

#### Scenario: A chain reaching another tenant through tenant-less hops is rejected

- **GIVEN** a tenant-scoped aggregate whose rows reach another tenant's payment methods through a chain of
  relations (for example business partner → legal entities → business partners → payment methods)
- **WHEN** a caller uses that chain in `where`, `relations` or `order`, in the query or the `constraint`
- **THEN** the request SHALL be rejected as a bad request and the response SHALL contain no value of the
  other tenant

### Requirement: A declared traversable relation is crossed one hop only

A relation the aggregate declares traversable SHALL be usable from the root in every surface listed
above. Inside it, only the target's own scalar fields SHALL be usable: any relation of the target —
a relation key inside the relation's `where`, a nested `relations` entry, or a further segment of a
dotted path — SHALL be rejected.

#### Scenario: A declared relation is filtered, loaded and sorted

- **GIVEN** a tenant-scoped aggregate that declares `businessPartner` traversable
- **WHEN** a caller sends `relations: { businessPartner: true }`,
  `where: { businessPartner: { tin: { iLike: '%B%' } } }` and
  `order: [{ field: 'businessPartner.tin', dir: 'asc' }]`
- **THEN** the request SHALL succeed and return only rows inside the caller's tenant scope

#### Scenario: A second hop through a declared relation is rejected

- **GIVEN** the same declaration
- **WHEN** a caller sends `where: { businessPartner: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } }`
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A nested relations entry under a declared relation is rejected

- **WHEN** a caller sends `relations: { businessPartner: { relations: { partnerPaymentMethods: true } } }`
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A relation key inside a declared relation node's where is rejected

- **WHEN** a caller sends `relations: { businessPartner: { where: { legalEntities: { name: { eq: 'x' } } } } }`
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A two-hop dotted path is rejected

- **WHEN** a caller sends `order: [{ field: 'businessPartner.legalEntities.name', dir: 'asc' }]`
- **THEN** the request SHALL be rejected as a bad request

### Requirement: Query keys are classified by the aggregate's field declarations, not by their shape

Each key the caller names SHALL be classified against the aggregate's declared fields: a scalar field is
usable; a relation is usable only per the two requirements above; a key that names no declared field is
rejected. Inside a declared relation, keys SHALL be classified against the target aggregate's declared
fields the same way. A dotted path SHALL be classified segment by segment. The logical operators `and`,
`or` and `not` SHALL be traversed, with `and`/`or` holding a list and `not` a single clause.

#### Scenario: A filter on an own scalar field is allowed

- **WHEN** a caller filters, sorts or aggregates by a scalar field of the aggregate
- **THEN** the request SHALL be processed and narrowed by the tenant predicate as before this change

#### Scenario: An unknown key is rejected

- **WHEN** a caller sends a `where` key, an `order` field or an aggregation field that names no declared
  field of the aggregate
- **THEN** the request SHALL be rejected as a bad request

#### Scenario: A relation key with a leaf-shaped value is still a relation

- **GIVEN** an undeclared relation `legalEntity`
- **WHEN** a caller sends `where: { legalEntity: { eq: 'x' } }`
- **THEN** the request SHALL be rejected as a bad request

### Requirement: A rejected tenant-scoped query is a client error that names only the offending path

A rejection SHALL happen before the operation reads any data and before the tenant predicate is composed.
It SHALL never strip the offending part and run the rest. The response SHALL be a bad request (status
400 on REST and on the GraphQL error's original error) carrying a translation key and the offending path
as its only parameter; it SHALL NOT contain any tenant identifier or any stored value. A query input that
is not an object, a top-level key outside the query language's blocks (`where`, `relations`, `order`,
`aggregation`, `limit`, `offset`), an `order` that is not a list, or a logical operator of the wrong
shape SHALL be rejected the same way. An absent or `null` query input SHALL count as absent.

#### Scenario: The same error over both transports

- **WHEN** the same rejected query is sent over REST and over GraphQL
- **THEN** both responses SHALL carry status 400, the same translation key and the offending path

#### Scenario: Nothing is stripped

- **WHEN** a query combines an allowed own-field filter with an undeclared relation filter
- **THEN** the whole request SHALL be rejected, never answered with the allowed part alone

#### Scenario: A malformed query input is rejected as a bad request

- **WHEN** a caller sends a query statement that is a string, an array or a number, or that carries an
  unknown top-level key such as `include`
- **THEN** the request SHALL be rejected as a bad request, not as a server error

#### Scenario: A missing principal is still a misconfiguration

- **WHEN** an operation carrying the tenant read scope receives no principal
- **THEN** it SHALL fail with the misconfiguration error before any query input is inspected
