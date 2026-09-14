## MODIFIED Requirements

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
this ordering was designed against; as of this change it IS `hasTenant: true`, so this composition is
now live for that module's writes — the ordering requirement is exercised, not merely designed-against.)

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
