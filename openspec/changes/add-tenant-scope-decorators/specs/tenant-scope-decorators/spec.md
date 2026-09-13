## Purpose

Defines the runtime contract of tenant scoping on a generated module: what a read operation is
narrowed to, what a write operation is refused for, and how both behave when the caller's tenant scope
cannot be established. States what the mechanism enforces and, just as explicitly, what it does not —
so a reader never mistakes a transport-level guard for a persistence-level one.

## ADDED Requirements

### Requirement: A read on a tenant-scoped aggregate returns only rows inside the caller's tenant scope

Every read operation of an aggregate declared tenant-scoped (`find-by-id`, `find`, `get`, `paginate`,
`count`, `sum`, `max`, `min`) SHALL return only rows whose tenant property intersects the authenticated
caller's tenant scope. The scope is taken exclusively from the authenticated principal's derived tenant
list, which is read-only for the client per **BR-IAM-ACCOUNT-003**; a value supplied in the request body,
query or headers SHALL NOT influence it.

The predicate SHALL be applied on the server side of the merged query, so the operation behaves
identically over REST and GraphQL and regardless of which of the two query inputs the caller populated.

#### Scenario: A row belonging to another tenant is invisible

- **GIVEN** an authenticated caller whose tenant scope is `{T1}` and a row whose tenant property is `T2`
- **WHEN** the caller issues `find`, `get` or `paginate` with no filter of its own
- **THEN** the row SHALL NOT appear in the response
- **AND** `count` over the same request SHALL NOT include it

#### Scenario: Fetching another tenant's row by its id yields not-found

- **GIVEN** the same caller and the id of the row whose tenant property is `T2`
- **WHEN** the caller issues `find-by-id` with that id
- **THEN** the response SHALL be a not-found outcome
- **AND** the response SHALL NOT disclose any field of that row

### Requirement: The caller's own filter can narrow the tenant scope but never widen or cancel it

A caller-supplied filter SHALL be combined with the server's tenant predicate under a conjunction, on
every read operation. This holds for BOTH query inputs a generated endpoint exposes — the query
statement and the constraint — because both are populated from the request and are therefore
caller-controlled.

A caller-supplied disjunction SHALL NOT admit any operand outside the caller's tenant scope: the tenant
predicate applies to the disjunction as a whole, not to one of its operands.

#### Scenario: A caller filter narrows the result

- **GIVEN** a caller whose tenant scope is `{T1, T2}` and rows in `T1` and `T2`
- **WHEN** the caller filters for `T1`
- **THEN** only `T1` rows SHALL be returned

#### Scenario: A caller filter naming a foreign tenant returns nothing

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller filters explicitly for tenant `T2`
- **THEN** the response SHALL contain no rows
- **AND** the response SHALL NOT be an error that distinguishes "no such tenant" from "not your tenant"

#### Scenario: A disjunction supplied by the caller stays inside the scope

- **GIVEN** a caller whose tenant scope is `{T1}` and rows in `T1` and `T2`
- **WHEN** the caller supplies a disjunction of two or more predicates, none of which mentions the tenant
  property
- **THEN** every returned row SHALL belong to `T1`
- **AND** no operand of the caller's disjunction SHALL be evaluated free of the tenant predicate

#### Scenario: A constraint supplied by the caller cannot displace the tenant predicate

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller populates the constraint input with a filter of its own, including one naming the
  tenant property
- **THEN** the tenant predicate SHALL still be applied
- **AND** the response SHALL contain no row outside `T1`

### Requirement: A write whose payload targets a tenant outside the caller's scope is rejected

Every write operation of a tenant-scoped aggregate (`create` single, `create` bulk, `update-by-id`,
`update` bulk, `upsert`) SHALL be rejected before any persistence occurs when the payload's tenant
property names a tenant outside the caller's tenant scope. The rejection SHALL be an authorization
outcome carrying a translatable message, and SHALL NOT be a silent drop or a silent rewrite of the
value.

A bulk payload SHALL be rejected in full when ANY of its items is out of scope; partial acceptance is
not permitted.

For `business-partner-portal/partner-contact` this check runs BEFORE the parent-derived tenant is
forced onto the payload by **BR-BPP-003**; the two compose in that fixed order.

#### Scenario: Creating a row in a foreign tenant is refused

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller creates a row whose payload tenant property is `T2`
- **THEN** the request SHALL be rejected with an authorization outcome
- **AND** no row SHALL be persisted

#### Scenario: Moving an existing row into a foreign tenant is refused

- **GIVEN** a caller whose tenant scope is `{T1}` and a row it can read
- **WHEN** the caller issues `update-by-id` setting the tenant property to `T2`
- **THEN** the request SHALL be rejected with an authorization outcome
- **AND** the stored row SHALL be unchanged

#### Scenario: One out-of-scope item rejects the whole bulk payload

- **GIVEN** a caller whose tenant scope is `{T1}` and a bulk payload of three items, two in `T1` and one
  in `T2`
- **WHEN** the caller submits the payload
- **THEN** the request SHALL be rejected
- **AND** none of the three items SHALL be persisted

#### Scenario: A payload with no tenant property is refused as a bad request

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller submits a write payload that omits the tenant property the aggregate declares
- **THEN** the request SHALL be rejected as a bad request naming the missing property
- **AND** the rejection SHALL NOT be silently treated as "no tenant restriction"

### Requirement: Tenant scoping fails closed

When the caller's tenant scope cannot be established, the operation SHALL fail rather than proceed
unscoped. Two cases are distinguished:

- **No authenticated principal reaches the operation** — the endpoint is misconfigured (tenant scoping
  was requested without the principal being supplied). The operation SHALL fail with an error naming the
  misconfiguration, on reads and on writes alike. It SHALL NOT run as an unfiltered query.
- **The principal is present but its tenant scope is empty** — a read SHALL return no rows and a write
  SHALL be rejected with an authorization outcome. Neither SHALL be treated as "unrestricted".

#### Scenario: Tenant scoping requested without a principal

- **GIVEN** an operation declared tenant-scoped whose principal is not supplied at call time
- **WHEN** the operation is invoked
- **THEN** it SHALL raise an error identifying the missing principal
- **AND** no unscoped query SHALL be executed and no row SHALL be written

#### Scenario: A principal with an empty tenant scope reads nothing

- **GIVEN** an authenticated caller whose tenant scope is empty
- **WHEN** the caller issues any read on a tenant-scoped aggregate
- **THEN** the response SHALL contain no rows

#### Scenario: A principal with an empty tenant scope writes nothing

- **GIVEN** the same caller
- **WHEN** the caller issues any write on a tenant-scoped aggregate
- **THEN** the request SHALL be rejected with an authorization outcome
- **AND** no row SHALL be persisted

### Requirement: Both a scalar and a multi-valued tenant column are expressible, and the shape is declared

Tenant scoping SHALL support two column shapes, and the shape SHALL be declared by the operation, never
inferred from the runtime value:

- **Scalar** — the row carries one tenant. A row is in scope when its tenant value is a member of the
  caller's tenant scope.
- **Multi-valued** — the row carries a set of tenants. A row is in scope when that set intersects the
  caller's tenant scope, and a write is permitted only when the payload's set is wholly contained in the
  caller's scope.

The default shape SHALL be scalar, matching the shape of every tenant column that exists in this
repository today outside the ungenerated `message` bounded context.

#### Scenario: Scalar column, membership semantics

- **GIVEN** an aggregate whose tenant column holds a single tenant and a caller whose scope is `{T1, T2}`
- **WHEN** the caller reads
- **THEN** rows whose tenant value is `T1` or `T2` SHALL be returned and no other row SHALL be

#### Scenario: Multi-valued column, intersection on read

- **GIVEN** an aggregate whose tenant column holds a set of tenants and a caller whose scope is `{T1}`
- **WHEN** the caller reads
- **THEN** a row whose set is `{T1, T3}` SHALL be returned

#### Scenario: Multi-valued column, containment on write

- **GIVEN** the same aggregate and a caller whose scope is `{T1}`
- **WHEN** the caller writes a payload whose tenant set is `{T1, T3}`
- **THEN** the request SHALL be rejected, because `T3` is outside the caller's scope

### Requirement: The enforcement boundary is the transport layer, and the spec says so

Tenant scoping SHALL be enforced at the operation's entry point — the generated resolver and controller
— and SHALL NOT be enforced inside the persistence layer. A caller that reaches the aggregate's
repository or its application service by another route (an internal service call, a cross-context port,
a hand-written flow that does not carry the decorators) is NOT covered by this capability.

This boundary is deliberate: tenant scoping is caller-DEPENDENT authorization, and the aggregate's
persistence layer has no caller. The capability therefore makes no claim about internal callers, and the
design records why closing that gap belongs to the handler rather than to the repository.

#### Scenario: An internal caller is not scoped by this mechanism

- **GIVEN** a service in another bounded context that invokes the aggregate's application service
  directly, without passing through the generated resolver or controller
- **WHEN** it reads rows of the tenant-scoped aggregate
- **THEN** this capability SHALL make no guarantee about the tenants of the returned rows
- **AND** the documentation SHALL state that limitation rather than imply full coverage

#### Scenario: The documented surface matches the enforced surface

- **WHEN** the project's documentation describes tenant scoping
- **THEN** it SHALL name the transport layer as the enforcement point
- **AND** it SHALL NOT describe the mechanism as a persistence-level or database-level guarantee
