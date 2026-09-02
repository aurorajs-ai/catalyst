# masked-property-query-guard Specification

## Purpose

Pairs field masking with the Aurora Query DSL: a property declared `secret` or `password` stops
being referenceable from a query's `where`, `order` or `aggregation` — on the read operations AND
on the write operations that accept a query statement — so a caller can no longer route the stored
column past `@Format` by choosing the output key, nor use a predicate as a disclosure oracle.
States exactly what the code enforces and, just as explicitly, what it does not.

## Requirements

### Requirement: A masked property is not referenceable from a query statement

The system MUST reject a query statement that references a property whose declared type is `secret`
or `password`, on any of the three reference blocks: `where` (as a predicate key at any depth),
`order` (as an `OrderClause.field`), and `aggregation` (as an `AggregationBlock.fields[].field` or
as a `groupBy[]` entry). Rejection is evaluated on the FULLY MERGED statement — the caller's
`queryStatement` combined with the handler's `constraint` — so a masked reference cannot be smuggled
in through either one alone.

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

### Requirement: The guard covers every repository read operation, including the undecorated ones

The guard MUST run on every read operation the repository exposes — `find`, `findById`, `get`,
`paginate`, `count`, `max`, `min` and `sum` — with no per-operation and no per-handler opt-in. This
is a stricter surface than the `@Format` / `@ApplySchema` pipeline covers: `count` carries no
formatting decorator at all, and the aggregate operations receive their column as a plain argument,
so a guarantee expressed at the decorator layer would leave those paths open.

For `max`, `min` and `sum` the guard MUST additionally check the `column` argument itself, on the
synthesized statement that actually executes. That argument travels outside the caller's statement
and is merged in after the statement has already been inspected, so checking only the statement
leaves the column unguarded — the stored value then reaches the aggregate coercion step, where
nothing but a numeric cast stands between it and the caller.

#### Scenario: The count operation is guarded even though it carries no formatting decorator

- **WHEN** a caller invokes the module's `count` operation with `where: { token: { iLike: 'a%' } }`
- **THEN** the request SHALL be rejected

#### Scenario: The aggregate operations are guarded on their column argument

- **WHEN** a caller invokes `max`, `min` or `sum` naming a masked property as the target column, with no reference to it anywhere in the statement
- **THEN** each SHALL be rejected
- **AND** the stored value SHALL NOT reach the aggregate's numeric coercion

#### Scenario: The aggregate operations are guarded on their statement

- **WHEN** a caller invokes `max`, `min` or `sum` with a masked property inside `where`
- **THEN** each SHALL be rejected

### Requirement: The guard covers the write operations that accept a query statement

The guard MUST also run on EVERY write operation that accepts a caller-supplied `queryStatement` or
`constraint` — `updateById`, `update`, `updateAndIncrement`, `deleteById` and `delete` — because a
masked-property predicate there reproduces the same disclosure oracle on a write permission, with
no read permission on the secret at all. The guarantee is therefore NOT read-only.

The assertion MUST run BEFORE any statement is issued to the database, so a rejected write leaves
every row untouched. Rejecting only after the mutation has committed would be strictly worse than
not guarding: the caller learns the answer from a two-step probe AND the data is changed by a
request that reports failure.

#### Scenario: An update-by-id constraint cannot be used as an oracle

- **WHEN** a caller holding only the module's update permission supplies `constraint: { where: { password: { iLike: '<prefix>%' } } }`
- **THEN** the request SHALL be rejected
- **AND** the response SHALL NOT differ between a matching and a non-matching prefix

#### Scenario: A rejected write mutates nothing

- **WHEN** a write is rejected by the guard
- **THEN** the targeted row SHALL be byte-identical to its state before the request

#### Scenario: A masked predicate on a bulk delete is rejected

- **WHEN** a caller issues `delete` whose `where` names a masked property
- **THEN** the request SHALL be rejected and no row SHALL be deleted

#### Scenario: A delete-by-id constraint cannot be used as a destructive oracle

- **WHEN** a caller holding only the module's delete permission supplies a `constraint` whose `where` names a masked property
- **THEN** the request SHALL be rejected
- **AND** the response SHALL NOT differ between a matching and a non-matching prefix
- **AND** the targeted row SHALL still exist afterwards

#### Scenario: Both pagination statements are guarded

- **WHEN** a `paginate` call carries a masked reference in the caller's statement or in the handler's constraint
- **THEN** the request SHALL be rejected before any row or count is read

### Requirement: A masked reference is rejected, never silently dropped

The system MUST fail the request rather than strip the offending clause. Dropping is unsafe in three
distinct ways, each producing a wrong answer rather than a refusal: on a single-record read it
returns a DIFFERENT record instead of none; on a multi-record read it WIDENS the result set, which
is itself a fresh disclosure; and dropping an aggregation field silently changes the row shape the
caller asked for.

#### Scenario: A single-record read does not fall back to another record

- **WHEN** a `find` call whose only predicate is a masked property is rejected
- **THEN** no record SHALL be returned
- **AND** the caller SHALL receive an error, not an unfiltered first row

#### Scenario: A multi-record read does not widen

- **WHEN** a `get` call carrying a masked predicate is rejected
- **THEN** no rows SHALL be returned

### Requirement: Relation-scoped and dot-path references are covered

The guard MUST resolve a reference that reaches a masked property indirectly, following the queried
aggregate's own schema: a relation key inside `where` whose nested predicate names a masked property
of the relation target; a top-level `order` dot-path resolving to a relation target's masked
property; and the `where` / `order` of a node inside the `relations` block. Recursion depth is
bounded by the same maximum the DSL validator applies, so a deeply nested statement cannot exhaust
the guard. The dot-path walk is bounded by that same maximum and MUST NOT be recursive: a
self-referential relation makes an arbitrarily long dot-path expressible inside a single request
body, which a recursive walk turns into stack exhaustion and super-linear work — a denial-of-service
surface reachable with nothing but that module's read permission.

#### Scenario: A relation-keyed where predicate is rejected

- **WHEN** a read of an aggregate related to `iam/user` filters with `where: { user: { password: { iLike: '$2b$%' } } }`
- **THEN** the request SHALL be rejected

#### Scenario: A dot-path order is rejected

- **WHEN** a read sorts with `order: [{ field: 'user.password' }]`
- **THEN** the request SHALL be rejected

#### Scenario: A relations node's own clauses are covered

- **WHEN** a read passes `relations: { user: { where: { rememberToken: { isNull: false } } } }`
- **THEN** the request SHALL be rejected

#### Scenario: An unbounded dot-path over a self-referential relation cannot exhaust the guard

- **WHEN** a caller orders or groups by a dot-path that repeats a self-referential relation thousands of times
- **THEN** the guard SHALL NOT raise a stack-exhaustion error
- **AND** the work it performs SHALL stay bounded by the recursion maximum, not by the length of the path

### Requirement: An explicit named exemption is the only way to query by a masked property

A read call MUST be able to declare an exemption, and that exemption MUST name the exact properties
it covers together with a written reason; a blanket or boolean opt-out SHALL NOT exist. The
exemption SHALL be constructible only through the single dedicated factory the framework exposes —
not writable as a plain object literal — so that one grep over the repository yields the complete,
auditable list of trusted call sites. An exemption naming a property covers that property name for
the whole statement, including on a relation target.

Trust is therefore explicit rather than implicit-by-layer: being server-side code is not itself
sufficient. New code is blocked by default and must consciously opt out.

#### Scenario: The refresh grant keeps resolving the presented refresh token

- **WHEN** the refresh-token grant looks up its row with `where: { token: { eq: <presented> } }` under a declared exemption for `token`
- **THEN** the lookup SHALL succeed and return the exact row
- **AND** the rotation of the token pair SHALL complete unchanged

#### Scenario: Revocation keeps resolving the presented token

- **WHEN** token revocation looks up its row with `where: { token: { eq: <presented> } }` under a declared exemption for `token`
- **THEN** the lookup SHALL succeed and the row SHALL be marked revoked

#### Scenario: An exemption for a different property does not cover the one used

- **WHEN** a call declares an exemption for `rememberToken` and filters by `password`
- **THEN** the request SHALL be rejected

#### Scenario: A server-side call with no exemption is rejected like any other

- **WHEN** an internal service filters by a masked property without declaring an exemption
- **THEN** the call SHALL be rejected

#### Scenario: The set of exemption call sites is pinned

- **WHEN** the repository is scanned for uses of the exemption factory
- **THEN** the set of call sites SHALL match a reviewed allowlist, by file, by aggregate and by named properties
- **AND** an unreviewed addition SHALL fail continuous integration
- **AND** a use of the factory the scan cannot parse SHALL fail continuous integration rather than be silently omitted from the audit

### Requirement: A rejection reaches the caller as a translated, non-generic error

The rejection MUST be delivered as an HTTP 403 whose body carries `statusCode` equal to the real
status, a plain-English `message`, a `translation` key that resolves in every shipped frontend
locale bundle, and a `params` object naming the offending property and aggregate. It MUST NOT
surface as a generic 500, and it MUST NOT include any part of the stored value or the compiled SQL.

The body shape and the `params`-not-`placeholders` field name follow the contract owned by the
`translated-error-contract` capability. That capability owns the shared construction factory, the
migration of the pre-existing error bodies and the continuous-integration guard over them; this
requirement only obliges the new body to conform.

#### Scenario: The GraphQL caller receives a translatable error

- **WHEN** a GraphQL read is rejected by the guard
- **THEN** the error SHALL expose `statusCode` 403 and a `translation` key in its original-error payload
- **AND** the frontend SHALL be able to render a translated message from it

#### Scenario: The REST caller receives the same body

- **WHEN** a REST read is rejected by the guard
- **THEN** the response status SHALL be 403
- **AND** the JSON body SHALL carry the same `statusCode`, `message`, `translation` and `params` fields

#### Scenario: The error key exists in every shipped locale

- **WHEN** the frontend locale bundles are inspected
- **THEN** the `translation` key SHALL be present in each shipped language

#### Scenario: The error discloses nothing

- **WHEN** a rejection body is inspected
- **THEN** it SHALL NOT contain any fragment of the stored value, nor parametrized SQL, nor bound parameters

### Requirement: A malformed statement is left to the DSL validator

The guard MUST NOT become the error surface for a statement the Aurora Query DSL would itself
reject. It runs at a seam that sees the statement BEFORE the DSL validator, on a transport whose
body is not shape-checked, so it MUST tolerate any shape: a block that is not the type the DSL
declares SHALL fall through the guard untouched and reach the validator, which owns that error and
annotates it with the offending path.

#### Scenario: A malformed aggregation block does not become a guard error

- **WHEN** a caller posts an `aggregation` block with no `fields` array
- **THEN** the guard SHALL NOT raise an error of its own
- **AND** the caller SHALL receive the DSL validator's error, not an anonymous runtime type error

#### Scenario: A malformed order and a malformed relations node behave the same way

- **WHEN** a caller posts an `order` that is not an array, or a `relations` node that is `null`
- **THEN** in each case the validator's error SHALL reach the caller unchanged

### Requirement: A repository that does not declare its aggregate identity is refused, not skipped

The guard resolves a schema by the queried aggregate's declared identity. A repository that never
declares one MUST cause the request to FAIL, not to proceed unchecked: an unresolvable identity is a
wiring defect, and skipping the walk would leave that aggregate unguarded in silence while every
static check stayed green — those checks derive their universe of aggregates from the declarations
themselves, so a missing declaration is invisible to them.

The static check MUST therefore also be able to see the omission directly, by comparing the
repository classes it finds against the identity declarations it finds.

#### Scenario: A query on a repository with no declared aggregate identity is refused

- **WHEN** a repository that never declares its aggregate identity receives any query
- **THEN** the request SHALL fail with an error naming the misconfiguration
- **AND** the query SHALL NOT proceed unguarded

#### Scenario: The omission is detectable statically

- **WHEN** the repositories are scanned
- **THEN** a repository class with no aggregate-identity declaration SHALL fail continuous integration

### Requirement: The DSL validator and the criteria translation stay schema-agnostic

The Aurora Query DSL validator and the Drizzle criteria translation MUST NOT gain any knowledge of
`FieldSchema`, property types, or masking. They stay a wire-shape and injection-surface boundary
only (per the `aurora-query-dsl` capability). The masking concern is resolved one layer out, at the
repository, where the aggregate identity is already known.

#### Scenario: The generic translation layer carries no schema reference

- **WHEN** the DSL validator and the criteria translation are inspected
- **THEN** neither SHALL reference `FieldSchema`, a property type, or a masked-property set

### Requirement: The guarantee is scoped to query references, not to returned values

The guard MUST NOT be described or relied upon as a guarantee that a masked value can never be
returned. It rejects REFERENCES to a masked property from a query statement, on the read AND write
operations alike. It does not mask a value in a response — that remains the job of the `@Format`
pipeline, keyed by output name — and it therefore does not close a read path that returns raw rows
without formatting. Three residuals are recorded rather than claimed away:

- A read operation that returns unformatted rows leaks every masked column of the rows it returns.
  No such operation is enabled on any aggregate declaring a masked property today, and the guard
  does not prevent one from being enabled.
- A subclass that overrides a repository hook without delegating to the framework default bypasses
  the guard for that operation. No override exists anywhere today, and the framework default is the
  guarded one. A repository that never declares its aggregate identity is NOT a residual: that is a
  misconfiguration the guard refuses outright rather than skipping (see the requirement below).
- An aggregate with a repository but no field schema of its own cannot be registered and is
  therefore not guarded. Exactly one exists (the i18n satellite of a country aggregate), reviewed
  as safe because no masked property is reachable from it, and pinned so a second one fails
  continuous integration.
- A project SCAFFOLDED from this codebase inherits the guard, the registration file, the wiring in
  its composition root and the locale key — but the registration file it inherits names the source
  project's aggregates, none of which exist in the scaffold, so it must be pruned to the bounded
  contexts that project actually has. Its sibling schema-assembly file ships in the same state, so
  that much is a property of the scaffold rather than of this capability. What is specific here is
  that the code generator upserts each newly generated bounded context into the schema assembly and
  has no equivalent step for this registry: a module generated in a scaffolded project therefore
  joins the ORM schema and does NOT join the guard's registry.
- The static checks that keep the registration complete are NOT enforced in a scaffolded project:
  the general completeness check lives in a contracts suite that no scaffold template includes. A
  newly generated aggregate is therefore absent from the registration and unguarded there. The
  registration file's own mirrored unit spec DOES travel with the scaffold, but it hard-codes this
  source project's aggregate count and identities, so it fails on any scaffolded project regardless
  of whether the new aggregate got registered — noise a developer cannot act on to close this gap,
  not a signal. Closing both means the code generator emitting the registration per module and a
  checks equivalent travelling with the scaffold that reads the registry instead of pinning
  literals; each is out of this capability's scope.

#### Scenario: An unformatted read path is not covered

- **WHEN** a read operation that returns raw rows without the formatting pipeline is enabled on an aggregate declaring a masked property
- **THEN** that operation SHALL still return the stored value
- **AND** the guard SHALL NOT be cited as preventing it

#### Scenario: No aggregate enables an unformatted read path today

- **WHEN** the API surface of every aggregate declaring a masked property is inspected
- **THEN** none SHALL expose a read operation that bypasses the formatting pipeline

### Requirement: Every aggregate is registered, and the registry is enforced statically

The application MUST register EVERY aggregate it exposes in the schema registry the guard resolves
— not only the aggregates whose own schema declares a `secret` or `password` property. A masked
property is reachable BY RELATION from a parent that declares none, and the guard follows that edge
through the PARENT's schema; an aggregate absent from the registry is therefore not walked at all,
and every masked property behind it becomes referenceable again.

An aggregate absent from the registry SHALL NOT be guarded. That remains a fail-open branch and is
stated as one rather than claimed shut, but it is now reachable only by an aggregate the
application never declared at all, not by the ordinary case of an aggregate that declares no masked
property of its own.

The boundary MUST be closed statically: a check SHALL assert that every aggregate a repository
exposes — keyed by the exact aggregate name the repository assigns, which is the key the guard
resolves — has a registry entry, or else appears in a reviewed list of aggregates that have no
field schema to register at all. The check SHALL also assert that the registry holds no entry no
repository matches, and SHALL fail continuous integration otherwise. Registration MUST NOT require
editing a generated file, so a regeneration cannot silently drop it.

#### Scenario: An aggregate that declares no masked property is still registered

- **WHEN** the registry is inspected for an aggregate whose own schema declares no `secret` or `password` property but which relates to one that does
- **THEN** that aggregate SHALL have a registry entry
- **AND** a read on it that references the related aggregate's masked property SHALL be rejected

#### Scenario: Every aggregate a repository exposes is registered

- **WHEN** every repository in the application is scanned for the aggregate name it assigns
- **THEN** each aggregate found SHALL have a registry entry, or SHALL appear in a reviewed list of aggregates with no field schema of their own
- **AND** a missing entry SHALL fail continuous integration

#### Scenario: A stale registry entry is reported

- **WHEN** the registry holds an entry no repository's aggregate name matches
- **THEN** the check SHALL report it

#### Scenario: An unregistered aggregate is not guarded

- **WHEN** a read is issued against an aggregate with no registry entry
- **THEN** the query SHALL proceed unguarded
- **AND** this outcome SHALL be treated as a gap the static check must catch, not as intended behavior

#### Scenario: Registration survives regeneration

- **WHEN** the modules of a registered aggregate are regenerated by the code generator
- **THEN** the registration SHALL remain intact, because it lives outside every generated file
