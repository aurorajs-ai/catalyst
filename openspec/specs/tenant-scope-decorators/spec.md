# tenant-scope-decorators Specification

## Purpose

Defines the runtime contract of tenant scoping on a generated module: what a read operation is
narrowed to, what a write operation is refused for, and how both behave when the caller's tenant scope
cannot be established. States what the mechanism enforces and, just as explicitly, what it does not —
so a reader never mistakes a transport-level guard for a persistence-level one.

## Requirements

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
`update` bulk) SHALL be rejected before any persistence occurs when the payload's tenant
property names a tenant outside the caller's tenant scope. The rejection SHALL be an authorization
outcome carrying a translatable message, and SHALL NOT be a silent drop or a silent rewrite of the
value.

`upsert` is NOT among these operations. A tenant-scoped module MUST exclude `upsert` from generation
entirely (see the `backend-module-generator` capability's requirement on operations that carry no
`constraint` argument): `upsert` resolves an existing row by its own key and writes over it with a
signature that carries the payload-value check but no `constraint` slot for the row the key resolves
to, so a payload whose tenant value is in scope could still take over a row that belongs to a
different tenant. `upsert` therefore never reaches this requirement for a tenant-scoped aggregate —
generation itself refuses to emit it unscoped, rather than emitting it under a guarantee this
capability cannot back.

A bulk payload SHALL be rejected in full when ANY of its items is out of scope; partial acceptance is
not permitted.

When a tenant-scoped module also forces a tenant value onto the payload via a business rule downstream
of the transport layer, this check SHALL still run BEFORE that forcing logic — the two compose in that
fixed order, never the reverse. (`business-partner-portal/partner-contact`'s BR-BPP-003 is the module
this ordering was designed against; it is not currently `hasTenant: true` — see this change's design.md
D11 and Backlog task T-82 — so today no generated module exercises this composition, but the ordering
requirement holds for whichever module does.)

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

A payload that OMITS the tenant property is handled differently depending on whether the operation
CREATES a row or UPDATES one, because the two ask a different question of that property:

- **`create` (single and bulk)** — the tenant value decides where the row is BORN, so its absence is
  never harmless. A payload that omits it SHALL be rejected as a bad request naming the missing
  property, and that rejection SHALL NOT be silently treated as "no tenant restriction".
- **`update-by-id` and `update` (bulk)** — the row is already scoped by the row-level tenant predicate
  (the requirement below), so an absent tenant property means "do not touch it", not "unrestricted".
  A payload that omits it on an update SHALL NOT be rejected for that reason, and the row's tenant
  property SHALL remain unchanged. A PRESENT value that is out of scope is still rejected on an update
  exactly as on a create — this distinction changes only what happens when the property is missing.

#### Scenario: A create payload with no tenant property is refused as a bad request

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller submits a `create` payload that omits the tenant property the aggregate declares
- **THEN** the request SHALL be rejected as a bad request naming the missing property
- **AND** the rejection SHALL NOT be silently treated as "no tenant restriction"

#### Scenario: An update payload omitting the tenant property is treated as no change

- **GIVEN** a caller whose tenant scope is `{T1}` and a row it can read whose tenant property is `T1`
- **WHEN** the caller issues `update-by-id` or `update` (bulk) with a payload that omits the tenant
  property
- **THEN** the request SHALL NOT be rejected for that reason
- **AND** the row's tenant property SHALL remain unchanged

#### Scenario: A bulk update carrying the tenant property relocates every row it matches

- **GIVEN** a caller whose tenant scope is `{T1}` and a bulk `update` payload that includes the tenant
  property (even a value the caller is allowed to write)
- **WHEN** the query/constraint matches more than one row
- **THEN** that tenant value SHALL be written onto EVERY matched row — bulk update carries no per-row
  diff
- **AND** a caller that wants to leave the tenant column untouched on a bulk update MUST omit the
  property, not merely echo the row's current value

### Requirement: A write targeting a row outside the caller's tenant scope reaches no such row, independently of the payload's own tenant value

Validating the payload's tenant VALUE (the requirement above) is necessary but not sufficient: it says
nothing about the tenant of the ROW the write TARGETS. Every write operation of a tenant-scoped
aggregate that selects an existing row by id or by query — `update-by-id`, `update` bulk, and
`delete` (by id and bulk) — SHALL be scoped by the caller's tenant predicate on the ROW it selects, so
that a row whose tenant property lies outside the caller's tenant scope is never read, persisted, or
returned by the operation — even when the payload's own tenant value is one the caller is otherwise
allowed to write. (`upsert` is absent from this list for the same reason it is absent from the
requirement above: a tenant-scoped module excludes it from generation entirely.)

Without this, a caller scoped to tenant A could send `updateById(id: <a tenant B row>, payload: {
tenantId: A, … })`: the payload-value check alone passes, because `A` is in the caller's scope, and the
B row is updated AND moved into A — a cross-tenant write that also takes over a row the caller never
owned. The row-level check closes exactly that gap; it composes with, and does not replace, the
payload-value check.

The two checks are independent and both must pass: a request may name an in-scope payload tenant while
targeting an out-of-scope row (this requirement's scoping applies), or an out-of-scope payload tenant
while targeting an in-scope row (the previous requirement rejects it explicitly).

Unlike the payload-value check, the row-level check is NOT a distinct authorization outcome the
operation raises — it is the tenant predicate applied to the SAME row-selection query the operation
already runs (by id, or by the caller's query/constraint), the same way a read is scoped. The observable
result follows from that: an operation that looks up a single row before acting on it (`update-by-id`,
`delete-by-id`) finds nothing and yields the SAME not-found outcome as a read of a foreign row
— it SHALL NOT disclose that a same-id row exists in another tenant. An operation that acts on however
many rows a query resolves to (`update` bulk, `delete` bulk) simply matches zero rows when every match
would have been foreign — the request SHALL NOT error, and SHALL persist no change.

#### Scenario: update-by-id targeting a foreign row yields not-found, even with an in-scope payload tenant

- **GIVEN** a caller whose tenant scope is `{T1}` and a row it cannot read, whose tenant property is `T2`
- **WHEN** the caller issues `update-by-id` naming that row's id, with a payload tenant value of `T1`
- **THEN** the response SHALL be the same not-found outcome a read of that row would yield
- **AND** the targeted row SHALL be unchanged in every field, tenant property included

#### Scenario: A bulk update whose query resolves only to foreign rows persists nothing and does not error

- **GIVEN** the same caller and a bulk `update` whose query/constraint would otherwise resolve to rows
  including one whose tenant property is `T2`
- **WHEN** the caller submits the payload
- **THEN** the response SHALL contain no error and no `T2` row in its result
- **AND** no row outside `{T1}` SHALL be persisted with any change

#### Scenario: delete-by-id on a foreign row yields not-found

- **GIVEN** the same caller and a row whose tenant property is `T2`
- **WHEN** the caller issues `delete-by-id` naming that row's id
- **THEN** the response SHALL be the same not-found outcome a read of that row would yield
- **AND** the row SHALL still exist afterward, unchanged

#### Scenario: A bulk delete whose query resolves only to foreign rows deletes nothing and does not error

- **GIVEN** the same caller and a bulk `delete` whose query/constraint would otherwise resolve to a row
  whose tenant property is `T2`
- **WHEN** the caller submits the request
- **THEN** the response SHALL contain no error
- **AND** the `T2` row SHALL still exist afterward, unchanged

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

### Requirement: A NULL tenant column is a global record, visible to every caller

A tenant column MAY be declared nullable. When it is, a row whose tenant value is `NULL` SHALL be
readable by every caller regardless of that caller's tenant scope — `NULL` means "this row has no
owning tenant", not "this row belongs to no one's scope". This is a WIDENING of the read predicate
relative to the non-nullable case, and it is deliberate: without it, every row with a `NULL` tenant
column would become invisible to every caller, because `NULL && ARRAY[...]` and `NULL IN (...)` both
evaluate to `NULL` (neither true nor false) rather than to a match.

This mirrors the semantics `report-tenant.scoper.ts` already implements for report cubes (a NULL
tenant makes a row globally visible), so a nullable tenant column behaves identically whether the
reader is a generated resolver/controller or a report cube.

The default is non-nullable: a tenant column that is NOT declared nullable keeps the bare predicate,
with no `NULL` branch and no widening.

#### Scenario: Scalar nullable column — a NULL row is visible to every caller

- **GIVEN** an aggregate whose tenant column is nullable and holds a single tenant, a caller whose
  scope is `{T1}`, and a row whose tenant value is `NULL`
- **WHEN** the caller reads
- **THEN** the `NULL`-tenant row SHALL be returned, alongside any row whose tenant value is `T1`

#### Scenario: Multi-valued nullable column — a NULL row is visible to every caller

- **GIVEN** an aggregate whose tenant column is nullable and holds a set of tenants, a caller whose
  scope is `{T1}`, and a row whose tenant column is `NULL`
- **WHEN** the caller reads
- **THEN** the `NULL`-tenant row SHALL be returned, alongside any row whose set intersects `{T1}`

#### Scenario: A non-nullable tenant column never widens

- **GIVEN** an aggregate whose tenant column is NOT declared nullable
- **WHEN** any read or write scenario in this capability is exercised
- **THEN** no `NULL`-branch predicate SHALL be emitted, and the bare membership/containment check
  applies exactly as described above

An explicit `tenantId: null` in a write payload is a PRESENT value, not a missing one — it therefore
never reaches the missing-property rejection above. It reaches the scope check instead, and fails it:
`null` is never a member of a caller's `dTenants` (a plain array of tenant ids), so `isInScope` rejects
it with the SAME authorization outcome as any other out-of-scope value. There is no code path by which
a generated write endpoint (create, update-by-id, or update bulk) can persist or restore a `NULL`
tenant value — a global record is READABLE by every caller (the widening above) but not WRITABLE by
any of them through the generated surface. A NULL-tenant row can only originate outside this
capability's write path: a migration, a seed, or a direct database statement.

#### Scenario: An explicit NULL tenant value in a write payload is rejected, never written

- **GIVEN** a caller whose tenant scope is `{T1}`
- **WHEN** the caller submits a `create` or `update` payload whose tenant property is explicitly `null`
- **THEN** the request SHALL be rejected with the same authorization outcome an out-of-scope tenant
  value would receive — NOT the missing-property bad request, and NOT a silent acceptance
- **AND** no generated write endpoint SHALL ever persist a row with a `NULL` tenant value

### Requirement: A nullable tenant column's widening applies ONLY to reads — a write never selects a NULL-tenant row through it

The read-side widening above (a `NULL` tenant value is visible to every caller) SHALL NOT extend to
any write operation that selects an existing row before acting on it — `update-by-id`, `update` bulk,
`delete-by-id`, and `delete` bulk. For these operations the row-selection predicate SHALL always be
the bare membership/containment check, exactly as if the column were non-nullable, regardless of the
column's declared nullability.

This is deliberate and distinct from the read requirement above: the SAME predicate that scopes which
rows a write operation may select is also translated into the literal `WHERE` of the write's own SQL
statement (`deleteById`/`updateById` reuse the merged find statement for both the existence check and
the executed `DELETE`/`UPDATE`). Widening that predicate for a `NULL` tenant value would not just make
a global record visible — it would make it writable and deletable by every caller, and this project
has no soft delete, so an unscoped `delete-by-id` is unrecoverable.

#### Scenario: A NULL-tenant row is not reachable by update-by-id or delete-by-id, even on a nullable column

- **GIVEN** an aggregate whose tenant column is nullable, and a row whose tenant value is `NULL`
- **WHEN** any caller issues `update-by-id` or `delete-by-id` naming that row's id
- **THEN** the operation SHALL yield the same not-found outcome a read of a foreign-tenant row would
  yield
- **AND** the row SHALL be unchanged

#### Scenario: A bulk update or delete whose query would otherwise resolve a NULL-tenant row matches nothing

- **GIVEN** the same aggregate and a bulk `update` or `delete` whose query/constraint would otherwise
  resolve to a row whose tenant value is `NULL`
- **WHEN** any caller submits the request
- **THEN** the response SHALL contain no error and the `NULL`-tenant row SHALL NOT be among the
  affected rows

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
