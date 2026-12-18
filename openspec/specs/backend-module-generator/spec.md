# backend-module-generator Specification

## Purpose
TBD - created by archiving change generator-payload-first-auth-arg-order. Update Purpose after archive.

## Requirements

### Requirement: Tenant-aware write endpoints emit payload-first argument order

Generated backend write endpoints for `hasTenant: true` modules SHALL pass the
write payload at positional index 0 of the handler's `main()` call, with the
authenticated `account` placed AFTER the payload. This applies to the resolver,
the controller, and the handler of every write operation that carries
`@ApplySchema`: create (single), create (bulk), update-by-id, update (bulk),
and upsert. The resolver/controller emit `@Args('payload')` / `@Body()` payload
parameter BEFORE the `@CurrentAccount() account` parameter, and call
`this.handler.main(payload, account, ...)`; the handler's `main()` signature
lists `payload` before `account`. The ordering is gated by the module's
`hasTenant` flag; non-tenant modules emit no `account` parameter.

The `account` parameter SHALL be typed `IamAccount`, imported from `@api/graphql` — never
`IamAccountResponse`, a type that resolves in no generated project. `IamAccount` satisfies
`TenantScopedAccount`, the structural contract the core package's decorators declare their own
parameter against (see the `backend-module-generator` core-package import requirement).

#### Scenario: create handler emits payload before account

- **WHEN** a `hasTenant: true` module generates its create handler
- **THEN** the `main()` signature lists `payload` before the account parameter, typed `IamAccount`
  from `@api/graphql`, and the handler carries `@ApplySchema({ schema: <Aggregate>FieldSchema,
  operation: 'create' })` with no `payloadIndex`

#### Scenario: create resolver passes payload first to the handler

- **WHEN** a `hasTenant: true` module generates its create resolver
- **THEN** `@Args('payload') payload` appears before `@CurrentAccount() account`, and the dispatch is `this.handler.main(payload, account, ...)`

#### Scenario: create controller passes payload first to the handler

- **WHEN** a `hasTenant: true` module generates its create controller
- **THEN** `@Body() payload` appears before `@CurrentAccount() account`, and the dispatch is `this.handler.main(payload, account, ...)`

#### Scenario: update-by-id, update-bulk and upsert follow the same order

- **WHEN** a `hasTenant: true` module generates its update-by-id, update (bulk), or upsert handler, resolver, or controller
- **THEN** the payload precedes the account in both the parameter list and the `main()` dispatch, and any trailing arguments (`constraint`, `queryStatement`, the meta object) keep their existing relative order

#### Scenario: non-tenant module emits no account argument

- **WHEN** a `hasTenant: false` module generates any write endpoint
- **THEN** no `account` parameter and no `@CurrentAccount()` decorator are emitted, and the payload remains at positional index 0

### Requirement: Write contracts are asymmetric for a create-only property

The generator MUST emit the create and update write contracts of an aggregate ASYMMETRICALLY for a
property declaring `createOnly: true`: the property SHALL be declared in the create input, in the
create-many input and in the create DTO, and SHALL be ABSENT from the update-by-id input, from the
bulk update input and from both update DTOs. Exclusion — not "optional" — is the contract on the
update side: the public schema does not advertise as modifiable something that is never accepted.

The three GraphQL input blocks and the three write DTOs are produced by the same property-allowance
predicate, so the asymmetry SHALL be expressed as an option on that predicate, set to exclude
`createOnly` on the UPDATE emissions only. An aggregate declaring no `createOnly` property SHALL
emit all six artifacts byte-for-byte as before.

Exclusion governs the SHAPE of the public contract, not the runtime outcome: it was MEASURED for
`readOnly` that a REST DTO in this backend is a compile-time-only type with no runtime effect. The
runtime half is the operation-aware rejection in the write pipeline, and neither half substitutes
for the other.

#### Scenario: Create-only field present in create contracts

- **WHEN** the SDL and the DTOs are emitted for an aggregate with a `createOnly` property
- **THEN** the create input, the create-many input and the create DTO SHALL each declare that field

#### Scenario: Create-only field absent from update contracts

- **WHEN** the same artifacts are emitted
- **THEN** neither update input nor either update DTO SHALL declare that field

#### Scenario: An aggregate without the flag emits unchanged contracts

- **WHEN** the SDL and the DTOs are emitted for an aggregate declaring no `createOnly` property
- **THEN** all six artifacts SHALL be identical to those emitted before this capability existed

#### Scenario: A read-only property stays excluded from every write contract

- **WHEN** the same aggregate also declares a `readOnly` property
- **THEN** that property SHALL remain absent from the create contracts as well, unchanged by this requirement

### Requirement: Object-form `@ApplySchema` with an explicit operation, and no `payloadIndex`

Generated write handlers SHALL emit `@ApplySchema` in its OBJECT form, carrying an explicit
`operation`, and MUST NOT emit a `payloadIndex` option. With the payload at positional index 0 (per
the payload-first ordering) the option's default of 0 is already correct, so emitting it would add a
token that says nothing.

The emitted operation SHALL be `'create'` on the create and create-many handlers, and `'update'` on
the update-by-id handler, the bulk update handler and the upsert handler. The choice SHALL NOT be
conditional: no predicate over the aggregate's properties gates the emitted form, and the generated
shape SHALL be the same whether or not the aggregate declares a `createOnly` property.

The array form SHALL NOT be emitted by any template, because the decorator no longer accepts it.
A generated handler that still carried it would not compile.

Unconditional emission is normative for a measured reason, not for uniformity. The previous
conditional gate read only the aggregate's OWN properties, while the write pipeline forwards the
declared operation through the relation recursion at every level. A parent aggregate whose RELATED
aggregate declares a frozen key was therefore emitted as a create and accepted that key on an update
through the parent. A predicate that resolves relations at generation time was considered and
rejected: it would turn a pure filter into schema I/O, would need cycle and depth handling, and would
make a module's emitted code depend on files it does not declare — so editing a child schema would
silently change the parent's output. Emitting the operation always removes the gap with no
cross-schema resolution at all.

Additional-API MUTATION handlers also emit the decorator, with `operation: 'update'` fixed — see the
requirement "Additional-API mutation handlers emit `@ApplySchema` with a fixed `update` operation".
Additional-API QUERY handlers emit no `@ApplySchema` or `@Sanitize` decorator of any form, so the
write pipeline does not run for them and no operation applies.

#### Scenario: create handler emits the object form with the create operation

- **WHEN** a `hasTenant: true` write handler of the create family is generated
- **THEN** it emits `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'create' })` and
  contains no `payloadIndex` token

#### Scenario: update handlers emit the object form with the update operation

- **WHEN** the update-by-id and bulk update handlers are generated for any aggregate
- **THEN** each emits `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`
- **AND** neither contains a `payloadIndex` token

#### Scenario: upsert handler emits the update operation

- **WHEN** the upsert handler is generated for any aggregate
- **THEN** it emits `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })`

#### Scenario: bulk create handler sanitizes the payload array

- **WHEN** a `hasTenant: true` module generates its create-bulk handler whose payload is typed
  `...Input[]`
- **THEN** the payload array is the first non-account argument of `main()`, so the emitted
  `@ApplySchema` — with `payloadIndex` left at its default of 0 — operates on the payload array
  rather than on the account

#### Scenario: an aggregate declaring createOnly emits the same shapes as one that does not

- **WHEN** the write handlers are generated for an aggregate declaring at least one `createOnly`
  property, and then for an aggregate declaring none
- **THEN** the emitted decorator of each corresponding handler is identical between the two
  aggregates

#### Scenario: no template emits the array form

- **WHEN** any generated write handler is emitted, for any aggregate
- **THEN** its rendered output contains no `@ApplySchema(<Aggregate>FieldSchema)` call in array form

#### Scenario: an additional-API handler declares no operation

- **WHEN** an additional-API handler whose `resolverType` is `query` is generated for that same
  aggregate
- **THEN** it emits no `@ApplySchema` or `@Sanitize` decorator in any form, so the write pipeline does
  not run for it and no operation applies
- **AND** the MUTATION branch of the same generator does declare one, fixed to `'update'`, per the
  requirement "Additional-API mutation handlers emit `@ApplySchema` with a fixed `update` operation"

### Requirement: Additional-API mutation handlers emit `@ApplySchema` with a fixed `update` operation

The additional-API handler generator SHALL emit, on the MUTATION (`!isQuery`) branch only,
`@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` as a method decorator on
`main()`, together with the two imports it requires: `ApplySchema` from the Catalyst core package,
and `<Aggregate>FieldSchema` from the module's `domain` sub-barrel. The emitted form SHALL be
identical, token for token, to the one the update-by-id handler already emits for the same
aggregate.

The QUERY (`isQuery`) branch SHALL emit no `@ApplySchema` and no `<Aggregate>FieldSchema` import. A
query scaffold receives no payload, so there is nothing to sanitize.

The emitted `operation` SHALL be the literal `'update'`, unconditionally. It is not an inference
about the custom verb: it mirrors exactly the payload type the same template already emits
(`<Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto`). The YAML declares a path, a resolver type and
an HTTP method, and nothing in it says whether the verb inserts or updates rows; the generator SHALL
NOT guess. Choosing `'create'` where the custom API only ever inserts rows is the developer's edit,
and the emitted guiding comment SHALL say so.

No `payloadIndex` SHALL be emitted. On the mutation branch `payload` is argument 0 of `main()`, and
`hasTenant: true` inserts `account` AFTER it, so the option's default of 0 is already correct in
both shapes. Emitting it would add a token that says nothing.

A guiding comment SHALL be emitted immediately above the decorator, naming the three edits that
belong to the developer and to nobody else: switch `operation` to `'create'` when the API can only
ever insert rows; declare `payloadIndex: N` when `payload` is moved off argument 0; remove the
decorator when the payload stops being aggregate-shaped. The comment SHALL state the reason the
decorator is safe over a custom payload type — the write pipeline is driven by the SCHEMA, not by
the payload, so a key the aggregate does not declare passes through untouched.

Emitting the decorator changes nothing for modules already on disk: it takes effect on the next
`catalyst generate` of each module.

**Evidence boundary.** What the scenarios below prove is (a) that the decorator is emitted, and (b)
that the real write pipeline, fed with a real aggregate `FieldSchema` and the shape the template
emits, rejects with a 400 the values measured as accepted today. What they do NOT prove is an
end-to-end HTTP 400 from a booted application over a regenerated module: no module is regenerated by
this change, and no scenario here asserts a transport-level response.

#### Scenario: a mutation additional-API handler emits the decorator and its imports

- **WHEN** an additional-API handler is generated for an entry whose `resolverType` is `mutation`
- **THEN** it emits `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` as a
  method decorator on `main()`
- **AND** it imports `ApplySchema` from the Catalyst core package and `<Aggregate>FieldSchema` from
  the module's `domain` sub-barrel
- **AND** its rendered output contains no `payloadIndex` token and no array-form
  `@ApplySchema(<Aggregate>FieldSchema)` call

#### Scenario: a query additional-API handler emits nothing

- **WHEN** an additional-API handler is generated for an entry whose `resolverType` is `query`
- **THEN** it emits no `@ApplySchema` and no `@Sanitize` decorator in any form
- **AND** it imports no `<Aggregate>FieldSchema`

#### Scenario: the emitted decorator is identical with and without `hasTenant`

- **WHEN** the same mutation additional-API entry is generated for a `hasTenant: true` module and
  for a `hasTenant: false` module
- **THEN** the emitted decorator line is byte-identical between the two
- **AND** in both, `payload` is the first parameter of `main()`, so the decorator's default
  `payloadIndex` of 0 addresses the payload and never the account

#### Scenario: the guiding comment names the developer's three edits

- **WHEN** a mutation additional-API handler is generated
- **THEN** the line immediately above the decorator is a comment naming the `'create'` switch, the
  `payloadIndex` declaration and the removal of the decorator as the developer's own edits

#### Scenario: the decorated shape rejects the values the undecorated path persists today

- **WHEN** a handler shaped exactly like the emitted mutation scaffold — `payload` at argument 0,
  carrying `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` — is invoked with
  each of the five values that `.backlog/docs/doc-7` section 5 measures as accepted by the
  undecorated path: a full ISO instant on a `date` field, a `Date` object on that same field, a
  scale-3 decimal on a `decimal[12,2]` field, a value outside `enumOptions` on an `enum` field, and
  a four-character string on a `char(3)` field
- **THEN** each invocation SHALL be rejected with a `BadRequestException`, whose HTTP status is 400
- **AND** the underlying write service SHALL NOT be reached

#### Scenario: a payload key the aggregate does not declare passes through untouched

- **WHEN** that same decorated shape is invoked with a payload carrying a key that the aggregate's
  `FieldSchema` does not declare
- **THEN** the key SHALL reach the handler body unchanged and SHALL NOT be rejected, so a custom
  payload type on a refined additional API keeps working

#### Scenario: a legal payload is unchanged by the decorator

- **WHEN** that same decorated shape is invoked with a payload whose every declared key holds a
  value the `FieldSchema` accepts
- **THEN** no exception SHALL be raised and every value SHALL reach the handler body with the
  normalization the aggregate's type handlers define

### Requirement: Method-level tenant decorators are unaffected by the reorder

Generated write endpoints SHALL keep their method-level `@TenantPolicy()`
decorator in place after the argument reorder. These decorators are applied to the method rather than to
a parameter, so the payload-first reorder does not move them.

The decorator SHALL, however, carry the positional index of the payload and the positional index of the
account as explicit arguments, because those indices are exactly what the payload-first reorder changed.
A bare `@TenantPolicy()` would depend on the legacy positional defaults, which the reorder invalidated.

#### Scenario: write resolver keeps TenantPolicy

- **WHEN** a `hasTenant: true` write resolver is generated
- **THEN** `@TenantPolicy()` is still emitted as a method decorator on `main()`

#### Scenario: TenantPolicy carries the reordered indices

- **WHEN** a `hasTenant: true` write resolver or controller is generated
- **THEN** the emitted `@TenantPolicy()` SHALL declare the payload index and the account index matching
  the payload-first signature emitted beside it

### Requirement: Additional-api mutation scaffold emits payload-first; query branch unchanged

The additional-api generator SHALL emit the mutation (`!isQuery`) scaffold with
the payload before the account, so the `@ApplySchema` the same scaffold now carries
sanitizes the payload rather than the account. The query (`isQuery`) branch, which has no
payload and no `@ApplySchema`, MUST keep the account as its first argument.

#### Scenario: additional-api mutation scaffold is payload-first

- **WHEN** a `hasTenant: true` module generates an additional-api mutation handler, resolver, or controller
- **THEN** the payload precedes the account in both the parameter list and the `main()` dispatch

#### Scenario: additional-api query scaffold keeps account first

- **WHEN** a `hasTenant: true` module generates an additional-api query handler, resolver, or controller
- **THEN** the account remains the first argument, and no payload or `@ApplySchema` is emitted

### Requirement: Array SDL fields emit non-null elements

Generated GraphQL SDL array fields SHALL emit non-null elements (`[X!]`); the element type MUST NOT be nullable. This applies to every `type: array` field regardless of its `arrayOptions.type` (`id`, `enum`, `varchar`, `jsonb`, …) and to every many-to-many `...Ids` relationship field. The element non-null marker is unconditional and is independent of the field's `nullable` flag. The list-level nullability remains governed by the field's `nullable` flag (the template's trailing `!` marker) and is unchanged: a nullable list of non-null elements renders `[X!]`, a non-null list of non-null elements renders `[X!]!`.

#### Scenario: scalar array of ids emits non-null elements

- **WHEN** a module generates SDL for a `type: array` field whose `arrayOptions.type` is `id`
- **THEN** the emitted field type contains `[ID!]` and never the bare `[ID]` for that field

#### Scenario: scalar array of a non-id element type emits non-null elements

- **WHEN** a module generates SDL for a `type: array` field whose `arrayOptions.type` is `enum` or `varchar`
- **THEN** the emitted field type contains `[<MappedType>!]` and never a bare `[<MappedType>]` for that field

#### Scenario: many-to-many Ids field emits non-null elements

- **WHEN** a module generates SDL for a many-to-many relationship field
- **THEN** the emitted `<singular>Ids` field type contains `[ID!]` and never the bare `[ID]`

#### Scenario: element non-null is applied across aggregate type and input types

- **WHEN** a module with an array field generates its aggregate object type, its Create input, and its Update input(s)
- **THEN** the array field emits non-null elements (`[X!]`) in each of those SDL blocks

#### Scenario: list-level nullability is preserved independently of the element marker

- **WHEN** a `type: array` field is generated with `nullable: true` versus `nullable: false`
- **THEN** the nullable field emits `[X!]` and the non-null field emits `[X!]!` — the element `!` is present in both, and the list-level `!` continues to track the field's `nullable` flag

### Requirement: Relationship and non-array SDL types are unchanged

Generated GraphQL SDL for relationship list types and non-array fields SHALL keep their existing shape. The array-element non-null change MUST NOT alter the one-to-many list type (`[Aggregate]`), the many-to-one / one-to-one scalar relation type (`Aggregate`), or any non-array scalar field type.

#### Scenario: one-to-many relation keeps nullable-element list

- **WHEN** a module generates SDL for a one-to-many relationship field
- **THEN** the emitted type is `[Aggregate]` (unchanged; the element non-null change does not apply to object-relation projections)

#### Scenario: many-to-one relation keeps its scalar type

- **WHEN** a module generates SDL for a many-to-one relationship field
- **THEN** the emitted type is the bare `Aggregate` (unchanged)

### Requirement: Aggregation operations emit a GraphQL resolver

The generator SHALL emit a GraphQL resolver under `@api/<module>/resolvers/` for each of the aggregation operations `count`, `sum`, `max`, and `min`, mirroring the existing `paginate` resolver shape. Each resolver SHALL inject the corresponding `@app` Handler (`<Bc><Op><Module>Handler`) by constructor, expose a single `@Query('<bc><Op><Module>')` method that delegates to `handler.main(...)`, and — when the module's `hasOAuth` flag is set — carry `@Auth('<bc>.<module>.get')`. The resolver SHALL forward `query`, `constraint`, and (when applicable) `timezone`/`contentLanguage` exactly as the `paginate` resolver does. Emission SHALL be default-on and gated by `isAllowPath`, so it is suppressed only when the operation is listed in the aggregate's `excludedOperations` (or its file path in `excludedFiles`).

#### Scenario: count resolver is emitted for a non-excluded aggregate

- **WHEN** an aggregate is generated whose `excludedOperations` does not list `count`
- **THEN** `@api/<module>/resolvers/<bc>-count-<module>.resolver.ts` is emitted, injecting `<Bc>Count<Module>Handler`, exposing `@Query('<bc>Count<Module>')`, and returning `Promise<number>`

#### Scenario: sum/max/min resolvers accept a field argument

- **WHEN** an aggregate is generated whose `excludedOperations` excludes none of `sum`, `max`, `min`
- **THEN** `<bc>-sum-<module>.resolver.ts`, `<bc>-max-<module>.resolver.ts`, and `<bc>-min-<module>.resolver.ts` are each emitted with an `@Args('field')` parameter that is passed as the first argument to `handler.main(field, ...)`

#### Scenario: aggregation resolver inherits the read permission

- **WHEN** a module with `hasOAuth` generates any aggregation resolver
- **THEN** the resolver class is decorated with `@Auth('<bc>.<module>.get')` and no new permission action is introduced

#### Scenario: excluded aggregation emits no resolver

- **WHEN** an aggregate lists `count` in its `excludedOperations`
- **THEN** no `<bc>-count-<module>.resolver.ts` is emitted and the resolver is absent from the `ApiResolvers` barrel

### Requirement: Aggregation operations emit a REST controller

The generator SHALL emit a REST controller under `@api/<module>/controllers/` for each of `count`, `sum`, `max`, and `min`, mirroring the existing `paginate` controller shape, injecting the same `@app` Handler used by the resolver and delegating to `handler.main(...)`. Emission SHALL be default-on and gated by `isAllowPath` under the same operation key as the resolver.

#### Scenario: count controller is emitted alongside its resolver

- **WHEN** an aggregate is generated whose `excludedOperations` does not list `count`
- **THEN** `@api/<module>/controllers/<bc>-count-<module>.controller.ts` is emitted and injects the same `<Bc>Count<Module>Handler`

#### Scenario: excluding an aggregation operation suppresses both transports

- **WHEN** an aggregate lists `sum` in its `excludedOperations`
- **THEN** neither `<bc>-sum-<module>.controller.ts` nor `<bc>-sum-<module>.resolver.ts` is emitted

### Requirement: Aggregation queries are declared in the GraphQL schema

The generated `<bc>-<module>.graphql` SDL SHALL declare a `Query` field for each non-excluded aggregation operation, each gated by the same `isAllowPath` guard used for the resolver file. `count` SHALL return `Int` and take `query`/`constraint`; `sum`, `max`, and `min` SHALL return `Float` and take a required `field: String!` plus `query`/`constraint`.

#### Scenario: count query field is declared

- **WHEN** the GraphQL SDL is generated for an aggregate that does not exclude `count`
- **THEN** the `Query` type contains `<bc>Count<Module>(query: QueryStatement, constraint: QueryStatement): Int`

#### Scenario: sum/max/min query fields require a field argument

- **WHEN** the GraphQL SDL is generated for an aggregate that does not exclude `sum`, `max`, or `min`
- **THEN** the `Query` type contains `<bc>Sum<Module>(field: String!, query: QueryStatement, constraint: QueryStatement): Float` (and the equivalent `Max`/`Min` fields)

#### Scenario: excluded aggregation field is omitted from the SDL

- **WHEN** an aggregate excludes `min`
- **THEN** the `Query` type contains no `<bc>Min<Module>` field

### Requirement: Missing @app handlers for sum/max/min are generated

The generator SHALL emit an `@app` Handler for `sum`, `max`, and `min` (which today expose only a service), so each aggregation resolver and controller can inject a Handler exactly as `paginate` does. The handler `main()` SHALL accept the `column`/`field` argument at positional index 0 (so it is stable regardless of `hasTenant`), followed — when the module's `hasTenant` flag is set — by `account: IamAccount` imported from `@api/graphql`, then `queryStatement`, `constraint`, and `handlerMeta`, and SHALL delegate to the existing service passing `column` and the trailing query arguments. Consistent with `count`/`paginate`, the `account` parameter SHALL NOT be forwarded to the service.

The account type is `IamAccount`, never `IamAccountResponse`: the latter is a class of the legacy code base that resolves in no Catalyst project. `IamAccount` carries `dTenants: string[]` non-optionally, so it satisfies the `TenantScopedAccount` contract the decorators declare, and it also carries `dPermissions` and `id`, which hand-written logic inside a generated handler may legitimately need.

#### Scenario: sum handler is generated and delegates to the service

- **WHEN** a non-tenant aggregate that does not exclude `sum` is generated
- **THEN** `@app/<module>/application/sum/<bc>-sum-<module>.handler.ts` is emitted, injects `<Bc>Sum<Module>Service`, and its `main(column, queryStatement?, constraint?, handlerMeta?)` calls `this.sumService.main(column, queryStatement, constraint, handlerMeta)`

#### Scenario: tenant-aware sum handler accepts account after column

- **WHEN** a `hasTenant` aggregate that does not exclude `sum` is generated
- **THEN** the handler imports `IamAccount` from `@api/graphql`, its `main()` signature is `main(column, account: IamAccount, queryStatement?, constraint?, handlerMeta?)` with `column` at index 0, and `account` is NOT passed to the service

#### Scenario: no generated handler names the legacy account class

- **WHEN** any aggregation handler is generated for a `hasTenant` aggregate
- **THEN** the rendered output contains the identifier `IamAccount` and SHALL NOT contain the identifier `IamAccountResponse`

#### Scenario: count handler is reused unchanged

- **WHEN** an aggregate that does not exclude `count` is generated
- **THEN** the existing `<bc>-count-<module>.handler.ts` is used without modification (no field argument; it already accepts `account` conditionally on `hasTenant`)

### Requirement: Aggregation @api artifacts are registered and excludable

The generator SHALL list each emitted aggregation resolver and controller in the `@api/<module>/index.ts` barrel arrays (`<Bc><Module>ApiResolvers` / `<Bc><Module>ApiControllers`) under an `isAllowPath` guard, so module registration via the NestJS module spread is automatic. `OPERATIONS_PATTERN_PATHS` in `path-allowed.ts` SHALL include the new `@api` controller and resolver paths for `count`, `sum`, `max`, and `min`, so listing one of these operations in `excludedOperations` suppresses the entire vertical (`@api` + `@app`).

#### Scenario: emitted aggregation resolver appears in the barrel

- **WHEN** an aggregate that does not exclude `count` is generated
- **THEN** `<Bc>Count<Module>Resolver` appears in the `<Bc><Module>ApiResolvers` array and `<Bc>Count<Module>Controller` in `<Bc><Module>ApiControllers`

#### Scenario: excludedOperations suppresses the full count vertical

- **WHEN** an aggregate lists `count` in `excludedOperations`
- **THEN** the `@api` count resolver/controller and the `@app` count handler/service are all suppressed, and none appear in the barrel

### Requirement: Aggregation zero-row semantics

Generated aggregation endpoints SHALL preserve the underlying repository return semantics: `count` returns `0` when no rows match, while `sum`, `max`, and `min` return `null` when no rows match.

#### Scenario: count over an empty result set returns zero

- **WHEN** a `count` query is executed and no rows match the `query`/`constraint`
- **THEN** the endpoint returns `0`

#### Scenario: sum over an empty result set returns null

- **WHEN** a `sum`/`max`/`min` query is executed and no rows match
- **THEN** the endpoint returns `null`

### Requirement: Tenant-aware aggregation endpoints thread the account

When the module's `hasTenant` flag is set, each aggregation resolver and controller SHALL emit the same tenant plumbing as `paginate`: the resolver applies `@TenantConstraint()` with the aggregate's measured tenant arguments and a `@CurrentAccount() account: IamAccount` parameter (imported from `@api/graphql`, satisfying the core package's `TenantScopedAccount` structural contract), and the dispatch passes `account` to `handler.main(...)`. For `count` the dispatch is `handler.main(account, query, constraint, meta)`; for `sum`/`max`/`min` it is `handler.main(field, account, query, constraint, meta)` — `field` stays at index 0. Non-tenant modules emit no `account` parameter and no `@TenantConstraint()`/`@CurrentAccount()`.

Because the constraint argument sits at a different positional index in `count` than in `sum`/`max`/`min`, the emitted `@TenantConstraint()` SHALL declare the constraint index and the account index of the signature it is attached to, rather than relying on a single default that cannot be right for both.

#### Scenario: tenant count resolver passes account

- **WHEN** a `hasTenant` aggregate generates the count resolver
- **THEN** the resolver carries `@TenantConstraint()` with the aggregate's tenant arguments and a `@CurrentAccount() account: IamAccount` parameter, and dispatches `this.handler.main(account, queryStatement, constraint, {...})`

#### Scenario: tenant sum resolver passes field before account

- **WHEN** a `hasTenant` aggregate generates the sum resolver
- **THEN** the dispatch is `this.handler.main(field, account, queryStatement, constraint, {...})` with `field` first

#### Scenario: the emitted indices match the emitted signature

- **WHEN** a `hasTenant` aggregate generates the `count` resolver and the `sum` resolver
- **THEN** each emitted `@TenantConstraint()` SHALL declare the constraint index and the account index of
  its own signature, and the two SHALL differ wherever the signatures differ

#### Scenario: non-tenant aggregation endpoint emits no account

- **WHEN** a non-tenant aggregate generates any aggregation resolver or controller
- **THEN** no `account` parameter, `@CurrentAccount()`, or `@TenantConstraint()` is emitted

### Requirement: Generating a module auto-registers its bounded context in the Drizzle aggregation

Generating any module of a bounded context SHALL register that bounded context into the backend Drizzle schema/relations aggregation file `src/@config/drizzle/aurora-drizzle-schema.ts`, without a developer editing it by hand. Registration MUST add the import `import { <bc>Schema, <bc>Relations } from '@app/<bc>/<bc>.relations';` (matching the aggregation's existing import style) and MUST insert the spread `...<bc>Schema` into the `auroraDrizzleSchema` object literal and the spread `...<bc>Relations` into the `auroraDrizzleRelations` object literal. The registration is driven from `CodeWriter.declareBackSchemaInBcRelations` — the same per-module hook that already assembles the per-BC `<bc>.relations.ts` — so it fires once per module and once per pivot.

#### Scenario: first module of a bounded context registers its aggregation entry

- **WHEN** the codegen generates the first module of bounded context `common` and the aggregation file has empty `auroraDrizzleSchema` / `auroraDrizzleRelations` object literals
- **THEN** the aggregation file gains `import { commonSchema, commonRelations } from '@app/common/common.relations';`
- **AND** `auroraDrizzleSchema` contains `...commonSchema`
- **AND** `auroraDrizzleRelations` contains `...commonRelations`

#### Scenario: pivot module registers its own bounded context

- **WHEN** the codegen processes a many-to-many pivot whose bounded context is `common`
- **THEN** the aggregation is registered under the pivot's own bounded context name `common` (not the owning module's bounded context, when they differ)

#### Scenario: a generated bounded context no longer requires manual aggregation editing

- **WHEN** a bounded context is generated end to end
- **THEN** its tables are reachable via `db.query.<table>` at runtime without any manual edit to `aurora-drizzle-schema.ts`

### Requirement: Drizzle aggregation registration is idempotent by bounded-context name

Registration into the Drizzle aggregation MUST be idempotent by bounded-context name. Because the hook fires once per module and once per pivot, generating multiple modules or pivots of the same bounded context — or re-running generate any number of times — SHALL converge to exactly one import and exactly one `...<bc>Schema` / `...<bc>Relations` spread pair for that bounded context. Idempotency MUST be decided by the spread-expression text (and the import specifier), never by appending blindly.

#### Scenario: second module of the same bounded context adds no duplicate

- **WHEN** the codegen generates a second module of bounded context `common` after the first already registered it
- **THEN** the aggregation still contains exactly one `import { commonSchema, commonRelations } from '@app/common/common.relations';`
- **AND** exactly one `...commonSchema` spread and exactly one `...commonRelations` spread

#### Scenario: re-running generation yields byte-identical output

- **WHEN** the registration runs twice with the same bounded-context name against the same aggregation file
- **THEN** the file content after the second run is identical to the content after the first run

#### Scenario: distinct bounded contexts each get their own entry

- **WHEN** the codegen registers bounded context `common` and later bounded context `tools`
- **THEN** the aggregation contains both spread pairs (`...commonSchema`/`...commonRelations` and `...toolsSchema`/`...toolsRelations`) and both imports

### Requirement: A cross-bounded-context relation declared in YAML SHALL be emitted, not dropped

A relation whose `relationship.modulePath` names a bounded context other than the declaring module's SHALL produce a Drizzle relation entry, instead of being discarded during relation building. Without it the relation exists in the generated GraphQL type and field schema while the layer that resolves it has no entry at all — leaving the relation to be added by hand or to fail at runtime with `Unknown relation`. The emitted entry MUST carry an explicit `from`/`to` pair derived from the declared foreign-key column, matching the shape same-bounded-context entries already use, so that the entry is self-contained and does not depend on the target module declaring a reverse relation.

For a many-to-many, the pivot's two foreign-key columns MUST be read off the pivot's own declared properties, matched by each side's `modulePath` — a pivot column IS a declared property. They MUST NOT be reconstructed from `relationship.singularName`, which is a presentation name and not a source of truth about a column: a pivot declaring `singularName: favorite` while its column is `accountId` would otherwise emit a column that does not exist.

#### Scenario: a cross-BC one-relation owner gets an entry

- **WHEN** a module in bounded context `hub` declares a property whose `relationship.modulePath` is `o-auth/application` and whose `relationship.field` is `application`
- **THEN** a relation entry labelled `application` is emitted for that module
- **AND** the entry names the target bounded context's table, with explicit `from` and `to` referring to the declared foreign-key column and the target's `id`

#### Scenario: a cross-BC many-relation gets an entry

- **WHEN** a module declares a many-to-many or one-to-many relationship whose target module lives in another bounded context
- **THEN** a relation entry is emitted for that module naming the target bounded context's table
- **AND** the entry carries an explicit `from`/`to` pair rather than a bare accessor

#### Scenario: a many-to-many takes its pivot columns from the pivot

- **WHEN** a many-to-many pivot declares a foreign-key column whose name differs from the relation's `singularName`
- **THEN** the emitted entry names the column the pivot declares, not one derived from `singularName`

#### Scenario: same-bounded-context behaviour is unchanged

- **WHEN** a module declares a relationship whose target lives in its own bounded context
- **THEN** the entry emitted is identical to the one emitted before this capability existed

### Requirement: Cross-bounded-context entries SHALL be upserted at the merged assembly point

Cross-bounded-context relation entries SHALL be written into the cross-BC relations block of the merged assembly file `src/@config/drizzle/aurora-drizzle-schema.ts`, one property per entry, through the same idempotent structural upsert already used for the per-bounded-context relations file. They MUST NOT be written into a per-bounded-context relations file: that file declares its relations over its own bounded context's schema map only, so another bounded context's table is not addressable there, and adding a foreign table to that map to make it addressable would place a foreign table inside a bounded context's own schema. Keeping cross-bounded-context entries segregated in one clearly named block at the assembly point is what keeps the boundary visible, and it keeps cross-BC wiring out of `@app/<bc>/` per HR-BRIDGES-001, whose anchor patterns forbid a file under `@app/<bc>/` importing from another `@app/<other-bc>/`. Generated cross-BC entries remain editable and `.origin`-reconciled like every other generated artifact, per HR-CODEGEN-001.

A single assembly point is irreducible: the relations object handed to the query engine must carry, per table, the complete union of that table's relations, and there is no per-model registration side-channel. What this capability removes is the hand-maintenance of that point, not the point.

#### Scenario: applying the same entry twice changes nothing

- **WHEN** the same cross-bounded-context relation entry is upserted twice against the same assembly file
- **THEN** the file content after the second upsert is identical to the content after the first

#### Scenario: an entry for an existing key is replaced in place

- **WHEN** a cross-bounded-context entry is upserted for a relation key that already has a property in the block
- **THEN** that property is replaced in place
- **AND** every other property in the block is left unchanged

#### Scenario: a module's own-BC entries and its cross-BC entries do not overwrite each other

- **WHEN** a module has both same-bounded-context and cross-bounded-context relations
- **THEN** the merged relations handed to the query engine contain the union of both sets for that module's table
- **AND** neither set replaces the other

### Requirement: Generation SHALL complete a cross-BC pair from either endpoint

Generating a module SHALL upsert its own cross-bounded-context entries and re-evaluate every declared cross-bounded-context relation whose source or target is that module, writing the entries whose counterpart now resolves. A pair therefore completes itself whichever module is generated second, with no manual step and no need for anyone to return to an earlier module. Because each entry is upserted independently and idempotently, generating in either order MUST converge to the same file.

#### Scenario: generating the target completes a previously skipped pair

- **WHEN** module `A` declares a relation to module `B` in another bounded context, `A` is generated while `B` does not exist, and `B` is generated afterwards
- **THEN** generating `B` writes the `A`-to-`B` entry
- **AND** no other entry in the block is modified

#### Scenario: generation order does not affect the result

- **WHEN** two modules in different bounded contexts that declare a relation between them are generated in one order, and the same pair is generated in the opposite order from the same starting state
- **THEN** the resulting assembly file is byte-identical in both cases

### Requirement: An unresolvable cross-BC target SHALL be skipped and reported, never silently omitted

A cross-bounded-context entry SHALL be written only when BOTH endpoints' modules actually resolve, and when either does not the generator MUST report the skip naming the relation and the unresolved side. A YAML declaration alone is NOT sufficient evidence that a module exists: a declared target may have no generated module. Both endpoints need that evidence, not only the target — the entry names the OWNER's per-bounded-context relations map and the owner's table key, neither of which exists until the owner's bounded context is generated. Reporting is the point of this requirement — an unresolvable relation that is silently omitted is invisible until a request fails at runtime, which is the defect this capability exists to remove.

#### Scenario: a declared relation whose target module is not generated is reported

- **WHEN** a module declares a cross-bounded-context relation whose target module has no generated module in the backend
- **THEN** no entry is written for that relation
- **AND** the generator reports the skip, naming the relation and the unresolved target

#### Scenario: a declared relation whose OWNER module is not generated is reported

- **WHEN** a cross-bounded-context relation is re-evaluated from the target's side and the owner's module has no generated module in the backend
- **THEN** no entry is written for that relation
- **AND** the generator reports the skip, naming the unresolved owner

#### Scenario: a skipped relation does not fail the generation run

- **WHEN** a generation run encounters one or more unresolvable cross-bounded-context endpoints
- **THEN** the run completes and every resolvable entry is still written

#### Scenario: an existing YAML with no generated target produces no entry

- **WHEN** a bounded context declares relations to a bounded context that has YAML definitions but no generated modules
- **THEN** the assembly file gains no entry for those relations
- **AND** each one is reported

### Requirement: A cross-bounded-context navigation list field SHALL be exposed in the GraphQL schema

A cross-bounded-context many-relation SHALL emit its navigation list field in the generated GraphQL schema definition for the owning aggregate, so that a relation the data layer can resolve is also reachable by a client. A relation entry without the corresponding schema field is unreachable, and a schema field without the entry fails at runtime; both halves are required for the relation to work. The field follows the existing rule that navigation list fields are always nullable.

This requirement is a regression guard rather than a behaviour change: the SDL template's only emission gates never inspect a relation's bounded context, so a navigation field already emitted identically for a same-BC or a cross-BC target. It is stated and pinned so that adding bounded-context-aware filtering to SDL emission fails loudly.

#### Scenario: a cross-BC many-to-many exposes its navigation field

- **WHEN** an aggregate declares a many-to-many relationship whose target aggregate lives in another bounded context
- **THEN** the generated schema for the owning aggregate exposes the navigation list field for that target
- **AND** the field is emitted as a nullable list

### Requirement: The relations spread is inserted in the spread region, preserving hand-written overrides

Inserting the `...<bc>Relations` spread into `auroraDrizzleRelations` MUST place it within the leading spread region — after the last existing `...<bc>Relations` spread and BEFORE the first named cross-bounded-context override property (e.g. `hubApp: {...}`, `iamAccount: {...}`). A new spread MUST NOT be appended after the named overrides, because a trailing spread would shadow the merged cross-BC override properties. The helper MUST anchor specifically the top-level `auroraDrizzleSchema` / `auroraDrizzleRelations` declarations. The `crossBcRelations` const and the named override properties are GENERATOR-OWNED and upserted per entry by the cross-bounded-context requirements above; the spread-insertion helper itself MUST still leave them alone, so that registering a bounded context never rewrites a cross-BC entry as a side effect. `auroraDrizzleSchema` is all-spreads and has no overrides, so appending a spread there is equivalent to spread-region insertion.

#### Scenario: new relations spread lands before the override properties

- **WHEN** `auroraDrizzleRelations` contains leading spreads followed by a named override property `iamAccount: {...}` and a new bounded context `common` is registered
- **THEN** `...commonRelations` appears after the last existing spread and before `iamAccount:`
- **AND** the `iamAccount` override property is preserved unchanged

#### Scenario: the crossBcRelations const and override bodies are untouched

- **WHEN** a bounded context is registered into an assembly file that also declares a `crossBcRelations` const and override properties with non-trivial bodies
- **THEN** the `crossBcRelations` const is unchanged by the registration
- **AND** every override property body is unchanged by the registration

#### Scenario: schema spread order is preserved

- **WHEN** a new bounded context is registered into `auroraDrizzleSchema`
- **THEN** the previously registered `...<bc>Schema` spreads keep their relative order and the new spread is added without reordering them

### Requirement: Non-canonical aggregation shape is skipped with a warning

Registration into the Drizzle aggregation MUST detect when a target object literal has been reshaped by a developer into a form the helper cannot safely anchor, and in that case MUST emit a warning and skip the mutation rather than clobber the customization. A missing aggregation file MUST also be a safe no-op (no throw). Skipping MUST leave the file unmodified.

#### Scenario: reshaped aggregation object literal is not clobbered

- **WHEN** `auroraDrizzleSchema` or `auroraDrizzleRelations` is not an inline object literal the helper can anchor (e.g. it was replaced by a function call or a spread of an imported constant)
- **THEN** the helper logs a skip warning naming the aggregation file
- **AND** the file content is left unchanged

#### Scenario: missing aggregation file is a no-op

- **WHEN** the aggregation file `src/@config/drizzle/aurora-drizzle-schema.ts` does not exist
- **THEN** the registration performs no write and does not throw

### Requirement: Empty-scaffold aggregation is a supported first-registration base case

Registration MUST support the empty-scaffold base case where `auroraDrizzleSchema` and `auroraDrizzleRelations` are empty object literals (`{}`), inserting the first spread into an otherwise empty object. The change MUST NOT require the scaffold template to pre-seed any bounded context.

#### Scenario: first spread inserted into an empty object literal

- **WHEN** a bounded context is registered into a freshly scaffolded aggregation whose objects are `{}`
- **THEN** the corresponding object literal contains exactly the one inserted spread
- **AND** the file is saved through the end-of-run formatting pass so the emitted shape is normalized

### Requirement: A reusable position-aware spread-upsert AST primitive backs the registration

The spread insertion MUST be implemented by a reusable, position-aware AST primitive (an idempotent spread-upsert over a `ts-morph` object literal) rather than inlined ad hoc in the registration method. The primitive MUST accept the spread-expression text and a position directive that inserts within the spread region (after existing spreads, before the first named property), and MUST be a no-op when the same spread expression already exists. The `CodeWriter` registration method consumes this primitive.

#### Scenario: primitive inserts a spread among existing spreads before named properties

- **WHEN** the primitive upserts a spread into an object literal that has leading spreads and trailing named properties, requesting spread-region placement
- **THEN** the new spread is placed after the last existing spread and before the first named property

#### Scenario: primitive is idempotent for an existing spread

- **WHEN** the primitive upserts a spread expression that already exists in the target object literal
- **THEN** the object literal is left unchanged

### Requirement: Relationship navigation list fields are always nullable in SDL

Generated GraphQL SDL relationship NAVIGATION list fields SHALL always emit a nullable list (`[Target]`, without the trailing list-level `!`), regardless of the property's `nullable` flag. This applies to the object-list navigation field of `many-to-many` and `one-to-many` relationships — the field whose type is `[<AggregateName>]`. The rationale is that the navigation projection is hydrated only when the query constraint includes the relation; create/update handlers re-read the record with an empty constraint, so the navigation comes back `null`, and a non-null list marker (`[Target]!`) makes the GraphQL layer raise `Cannot return null for non-nullable field`. The list-level `!` MUST NOT be bound to the property's `nullable` flag for these navigation fields.

This requirement governs ONLY the list-level marker of the relation navigation object-list. It does NOT change the element non-null marker (governed by "Array SDL fields emit non-null elements"), the many-to-many write-side input field `<singular>Ids: [ID!]` (whose list-level `!` continues to track `nullable`, because it models the required-ness of the relation in the INPUT payload), or the denormalized read-side `<singular>Ids: [GraphQLString!]` field gated by `relationship.isDenormalized` (a stored column, always hydrated, whose `!` remains correct).

#### Scenario: many-to-many navigation field is a nullable list regardless of nullable flag

- **WHEN** a module generates the aggregate object type for a `many-to-many` relationship property, with `nullable: false`
- **THEN** the emitted navigation field type is `[<AggregateName>]` — without a trailing list-level `!` — and is identical to the `nullable: true` case

#### Scenario: one-to-many navigation field is a nullable list regardless of nullable flag

- **WHEN** a module generates the aggregate object type for a `one-to-many` relationship property, with `nullable: false`
- **THEN** the emitted navigation field type is `[<AggregateName>]` — without a trailing list-level `!` — and is identical to the `nullable: true` case

#### Scenario: many-to-many write-side input field keeps tracking the nullable flag

- **WHEN** a module generates the Create/Update input for a `many-to-many` relationship property with `nullable: false`
- **THEN** the write-side field remains `<singular>Ids: [ID!]!` (element `!` unconditional, list-level `!` present because `nullable: false`), unchanged by this requirement

#### Scenario: denormalized read-side ids field is unchanged

- **WHEN** a module generates the aggregate object type for a denormalized (`relationship.isDenormalized`) `many-to-many` relationship property
- **THEN** the emitted `<singular>Ids: [GraphQLString!]` field keeps its list-level marker tracking `nullable`, unchanged by this requirement

### Requirement: Many-to-many pivot modules seed their permissions

Generating a many-to-many pivot module SHALL seed the pivot's CRUD permissions, the same way a first-class aggregate module does. The pivot-reference generation step (`addPivotReferences`) MUST call the code-writer's permission-seeding routine (`addSeedPermissions`) for each pivot's `CodeWriter`, mirroring the call the owning-module reference step (`addReferences`) already makes. Without this, the pivot module is generated with no seeded permissions, and any endpoint guarded by a pivot permission is unreachable.

The seeding MUST use the pivot's own bounded context and module identifiers (as already configured on the pivot's `CodeWriter`), so a pivot living in a different bounded context than its owning module seeds under the pivot's bounded context.

#### Scenario: pivot module seeds its CRUD permissions

- **WHEN** the codegen processes a many-to-many relationship whose pivot module has not yet been seeded
- **THEN** `addPivotReferences` invokes `addSeedPermissions` on the pivot's `CodeWriter`
- **AND** the pivot's CRUD permissions are seeded under the pivot's own bounded context

### Requirement: Many-to-many pivot repository hooks surface write failures

The generated parent repository's many-to-many pivot hooks SHALL surface a pivot write failure instead of swallowing it. Both the create hook (`createdAggregateHook`) and the update hook (`updatedByIdAggregateHook`) MUST re-throw the caught error after logging it, so a failed pivot insert/delete propagates as a failed create/update mutation rather than returning silent success.

This requirement governs only error propagation (no silent success). Transactional atomicity — wrapping the parent write and the pivot hook in a single database transaction so that a failed pivot write rolls back the parent write — is explicitly OUT OF SCOPE and left as a follow-up, because it requires a change to the core-back base repository's `create`/`updateById` flow (which affects every aggregate) rather than a code-generation change. The re-throw is a strict improvement over today's silent success and does not depend on the transactional follow-up.

#### Scenario: failed pivot write in the create hook propagates

- **WHEN** the generated `createdAggregateHook` catches an error from the pivot insert
- **THEN** the emitted hook logs the error AND re-throws it (the create mutation fails)

#### Scenario: failed pivot write in the update hook propagates

- **WHEN** the generated `updatedByIdAggregateHook` catches an error from the pivot reconciliation (insert/delete)
- **THEN** the emitted hook logs the error AND re-throws it (the update mutation fails)

### Requirement: Batch create splits base and companion rows under table strategy

For an aggregate with `i18nStrategy: 'table'` and at least one `isI18n: true` property, the batch/plural create service (`-create-__module_names__.service.ts.eta`) SHALL split each payload item into base-row fields and companion-only (`isI18n`) fields, resolve the operation language once from the `Content-Language` header, and per item: create or update the base row seeding/unioning `translatedLocales` with the resolved locale, then create the companion row for that (parent, language) pair. For aggregates without `i18nStrategy: 'table'` (embedded or plain), the batch create service SHALL keep inserting the raw payload array unchanged.

#### Scenario: batch create under table strategy splits and unions translatedLocales

- **WHEN** a batch create request targets an `i18nStrategy: 'table'` aggregate with `isI18n` fields
- **THEN** the generated batch create service resolves `lang` from `Content-Language`, and for each payload item creates/updates the base row with `translatedLocales` and creates the companion row via the injected `<Bc>Drizzle<Mod>I18nRepository`

#### Scenario: embedded and plain aggregates keep the flat batch insert

- **WHEN** a batch create request targets an `embedded` or non-i18n aggregate
- **THEN** the generated batch create service performs the unchanged flat `this.repository.insert(payload, ...)` call, with no companion repository injected

### Requirement: Reads resolve a server-side fallback locale; writes require Content-Language

The generated READ handlers of an `i18nStrategy: 'table'` aggregate (find, find-by-id, get, paginate) SHALL NOT require the `Content-Language` header: they pass the header value through to `coreAddI18nConstraintService.add(...)` as-is, and an absent or unknown locale falls back server-side to the `APP_FALLBACK_LANG` environment variable inside core-back (which also supports `'*'` for all translations); an explicit header overrides the default. The generated WRITE handlers (create, batch create, update-by-id, delete-by-id) SHALL keep their strict guard, throwing `BadRequestException` when the header does not resolve to a catalog language — writing to an implicit locale would silently corrupt data.

#### Scenario: read without Content-Language resolves the fallback locale

- **WHEN** a find/find-by-id/get/paginate request reaches an i18n-table handler without a `Content-Language` header
- **THEN** the handler does NOT throw; the i18n join is added with the pass-through (undefined) locale and core-back resolves `APP_FALLBACK_LANG`

#### Scenario: read with an explicit Content-Language overrides the default

- **WHEN** a read request carries `Content-Language: en` (or `'*'`)
- **THEN** the i18n join resolves that locale (or every translation for `'*'`), not the fallback

#### Scenario: writes still require the header

- **WHEN** a create/batch-create/update/delete request reaches an i18n-table handler without a resolvable `Content-Language`
- **THEN** the handler throws `BadRequestException` before touching the repositories

### Requirement: Companion where-clauses use the Query DSL WhereLeaf shape

Every `where` clause the generated create and delete-by-id services build against the `<agg>_i18n` companion table (under `i18nStrategy: 'table'`) SHALL express each field as a Query DSL `WhereLeaf` operator object (e.g. `{ eq: value }`, `{ in: [values] }`), never as a raw scalar value.

#### Scenario: create service's companion finder uses { eq: ... }

- **WHEN** the singular or batch create service (table strategy) builds the `finderQueryStatement` for the companion row it just created
- **THEN** each field of `where` is a `WhereLeaf` object (`{ eq: <value> }`), not a bare scalar

#### Scenario: delete-by-id service's companion queries use { eq: ... }

- **WHEN** the delete-by-id service (table strategy) deletes the companion row(s) — either the cascade branch (base language) or the single-locale branch
- **THEN** every field of the `where` clause is a `WhereLeaf` object (`{ eq: <value> }`), not a bare scalar

### Requirement: Base-table index excludes isI18n columns under table strategy

For an aggregate with `i18nStrategy: 'table'`, the base Drizzle schema template's table-level index list SHALL exclude any property with `isI18n: true`, since those columns exist only on the `<agg>_i18n` companion table. A non-i18n indexed property SHALL still produce a base-table index.

#### Scenario: an isI18n indexed property is not indexed on the base table

- **WHEN** an aggregate declares `isI18n: true` on a property that also declares `index: 'index'` or `index: 'unique'` (e.g. `name`/`slug` on `country`)
- **THEN** the base table's index block does not reference that column

#### Scenario: a non-i18n indexed property is still indexed on the base table

- **WHEN** an aggregate declares `index: 'index'` or `index: 'unique'` on a property without `isI18n`
- **THEN** the base table's index block references that column, unchanged

### Requirement: Generated update handlers compute their delta with the atomic payload diff

The generated update-by-id handler MUST compute the payload it hands to its persistence service with `Obj.diffAtomic`, never with `Obj.diff`. Because every aggregate property maps to exactly one column, a delta built by recursing into a value replaces that column with a fragment — silently, and with no error at any layer.

#### Scenario: The emitted handler calls the atomic diff

- **WHEN** the generator emits an update-by-id handler for any aggregate
- **THEN** the handler's delta line calls `Obj.diffAtomic(payload, <entity>)` and the emitted file imports `Obj` from `@aurorajs.dev/core-back` as before

#### Scenario: An aggregate with an array property round-trips an added element

- **WHEN** a generated update-by-id handler receives a payload adding an element to an array-typed property whose persisted value already holds other elements
- **THEN** the persistence service receives the complete array, and no element that was already stored is dropped

#### Scenario: An aggregate with an embedded i18n map keeps its untouched locales

- **WHEN** a generated update-by-id handler receives a payload changing one locale of an embedded `isI18n` map
- **THEN** the persistence service receives the complete map and every locale absent from the change survives the write

### Requirement: The embedded-i18n recompute no longer re-emits the raw map

The generated embedded-i18n recompute MUST NOT carry a flag whose only purpose is to re-emit the raw i18n map verbatim over the computed delta. That override existed solely to undo `Obj.diff`'s recursion; with the atomic diff the map is already emitted whole, and keeping the override would leave two mechanisms claiming the same field.

The recompute's remaining guards are business logic and MUST be preserved unchanged: the per-field presence guard that recomputes a field's derived search text only when that field's map is present in the payload, and the AND-gated recompute of the row-level translated-locales column only when every i18n field of the row is present — so a partial update never recomputes the union from a subset and never drops locales that only existed in an omitted field.

#### Scenario: The map override is gone from the emitted recompute

- **WHEN** the generator emits an update-by-id handler for an aggregate with embedded `isI18n` properties
- **THEN** the recompute block assigns only derived columns (search text, translated locales) and does not re-assign the raw i18n map field itself

#### Scenario: Partial updates stay non-destructive

- **WHEN** a payload carries only some of an aggregate's embedded i18n fields
- **THEN** the derived search text is recomputed only for the fields present, and the row-level translated-locales column is left untouched — unchanged from the behavior before this requirement

#### Scenario: Every handler archetype keeps its current recompute output

- **WHEN** the generator emits create, create-many, update-by-id, update-many, or upsert handlers for an aggregate with embedded i18n
- **THEN** the recompute each archetype emits is unchanged except for the removal of the raw-map override in update-by-id

### Requirement: The tenant decorators are imported from the Catalyst core package

Every generated resolver and controller that emits `@TenantConstraint()` or `@TenantPolicy()` SHALL
import both symbols, and the type of the `@CurrentAccount()` parameter, from the Catalyst core package
specifier `@aurorajs.dev/core-back`. The generator SHALL NOT emit an import of `@api/iam/shared` nor of
`IamAccountResponse` from `@app/iam/account`: neither path resolves in a generated project, so the
emitted module does not compile.

The generated account parameter SHALL be typed `IamAccount`, imported from `@api/graphql` — never
`IamAccountResponse`, a class of the legacy code base that resolves in no Catalyst project.
`IamAccount` carries `dTenants: string[]` non-optionally, so it satisfies `TenantScopedAccount` — the
structural contract the core package exports and the decorators declare their parameter against — and
it also carries `dPermissions` and `id`, which hand-written logic inside a generated handler may
legitimately need. `TenantScopedAccount` stays a core-package export with no consumer outside the
package; the generator never emits it as a parameter type.

The generator's own test suite SHALL assert the emitted import SPECIFIER, not only the emitted decorator
text. An assertion that the rendered output contains `@TenantConstraint()` passes while the import beside
it names a directory that does not exist; that is precisely how this defect survived.

#### Scenario: Tenant-aware resolver imports from the core package

- **WHEN** a `hasTenant: true` module generates any resolver carrying `@TenantConstraint()` or
  `@TenantPolicy()`
- **THEN** the rendered output SHALL contain an import of those symbols from `@aurorajs.dev/core-back`
- **AND** the rendered output SHALL NOT contain the substring `@api/iam/shared`
- **AND** the rendered output SHALL NOT contain the identifier `IamAccountResponse`

#### Scenario: Tenant-aware controller imports from the core package

- **WHEN** a `hasTenant: true` module generates any controller carrying `@TenantConstraint()` or
  `@TenantPolicy()`
- **THEN** the same three conditions SHALL hold for the controller's rendered output

#### Scenario: A non-tenant module imports neither decorator

- **WHEN** a `hasTenant: false` module generates any resolver or controller
- **THEN** no tenant decorator and no account parameter SHALL be emitted, and no import is added for them

#### Scenario: The generator suite pins the specifier

- **WHEN** the generator's test suite exercises a `hasTenant: true` render
- **THEN** at least one assertion SHALL compare the emitted import specifier to the exact string
  `'@aurorajs.dev/core-back'`

### Requirement: The tenant decorators are emitted with the aggregate's measured tenant column

The generator SHALL resolve the aggregate's tenant property from its declared schema and emit it as an
explicit argument of the tenant decorator, together with the property's shape (scalar or multi-valued)
and the positional index of the argument the decorator operates on. The decorator SHALL NOT be emitted
bare and SHALL NOT be left to guess the column name, the column shape, or the position of the account.

The positional indices SHALL be emitted from the generator's own knowledge of the signature it just
produced, so that the tenant decorator never has to identify the account by inspecting the runtime type
of an argument.

#### Scenario: Scalar tenant column is emitted by name

- **GIVEN** a `hasTenant: true` aggregate whose tenant property is a single-valued property named
  `tenantId`
- **WHEN** any read endpoint of that aggregate is generated
- **THEN** the emitted decorator SHALL name that property and declare the scalar shape

#### Scenario: Multi-valued tenant column is emitted with its shape

- **GIVEN** a `hasTenant: true` aggregate whose tenant property holds a set of tenants
- **WHEN** any read endpoint of that aggregate is generated
- **THEN** the emitted decorator SHALL name that property and declare the multi-valued shape

#### Scenario: The account position is emitted, not discovered

- **WHEN** a `hasTenant: true` write endpoint is generated
- **THEN** the emitted `@TenantPolicy()` SHALL carry the positional index of the account parameter of
  the very signature the generator emitted
- **AND** the emitted code SHALL NOT rely on the runtime constructor name of any argument to find the
  account

### Requirement: A tenant-scoped module with no tenant property fails generation loudly

Generation SHALL abort with a named error when a module declares `hasTenant: true` and its schema
declares no tenant property. The error SHALL identify the bounded context, the module, and the property
the generator looked for. Generation SHALL NOT fall back to a default property name, SHALL NOT emit a
bare decorator, and SHALL NOT emit a filter over a column the aggregate does not have — a filter over a
non-existent column is a runtime failure at best and a silently unscoped read at worst.

#### Scenario: hasTenant with no tenant property aborts

- **GIVEN** a module schema declaring `hasTenant: true` and no tenant property
- **WHEN** generation runs for that module
- **THEN** generation SHALL abort with an error naming the bounded context, the module, and the expected
  property
- **AND** no resolver, controller or handler file SHALL be written for that module

#### Scenario: hasTenant with a tenant property proceeds

- **GIVEN** the same module with a tenant property declared
- **WHEN** generation runs
- **THEN** generation SHALL complete and the emitted decorators SHALL name that property

### Requirement: A tenant-scoped module with no OAuth fails generation loudly

Every tenant-scoped verb unconditionally emits `@CurrentAccount() account: IamAccount` — the principal
`@TenantConstraint`/`@TenantPolicy` read `dTenants` off. That parameter is populated by an `@Auth(...)`
guard, which the generator only emits when `hasOAuth: true`. A module declaring `hasTenant: true` and
`hasOAuth: false` therefore generates cleanly but is unusable end to end: with no guard populating the
principal and no global `APP_GUARD` configured in this project, EVERY request to EVERY endpoint of that
module throws `TenantScopeMisconfiguredError` (a 500).

Generation SHALL abort with a named error when a module declares `hasTenant: true` and `hasOAuth: false`.
The error SHALL identify the bounded context and the module, and SHALL state the remedy (set
`hasOAuth: true`, or drop `hasTenant`). Generation SHALL NOT emit a tenant-scoped module that has no way
to populate the principal its own tenant scoping depends on.

#### Scenario: hasTenant with hasOAuth: false aborts

- **GIVEN** a module schema declaring `hasTenant: true` and `hasOAuth: false`
- **WHEN** generation runs for that module
- **THEN** generation SHALL abort with an error naming the bounded context and the module
- **AND** no resolver, controller or handler file SHALL be written for that module

#### Scenario: hasTenant with hasOAuth: true proceeds

- **GIVEN** the same module with `hasOAuth: true`
- **WHEN** generation runs
- **THEN** generation SHALL complete and the emitted `@Auth(...)` guard SHALL populate the
  `@CurrentAccount()` every tenant-scoped verb of that module depends on

### Requirement: A tenant-scoped module that does not exclude an operation with no `constraint` argument fails generation loudly

Some generated operations carry no `constraint` argument in their signature, so `@TenantConstraint()`
has nothing to scope them with. `getRaw` executes caller-supplied SQL with a signature of
`(account?, sql, timezone)`; `upsert` resolves an existing row by its own key and writes over it with a
signature that carries `@TenantPolicy()` over the incoming payload but no `constraint` slot for the row
the key resolves to — a payload whose tenant value is in scope can still take over a row that belongs to
a different tenant, because nothing scopes the lookup itself. Both are members of the same guarded set:
**any operation that writes or reads rows but takes no `constraint` argument**, not an arbitrary pair of
names — a future operation with that same shape joins the set the same way these two did.

Generation SHALL abort with a named error when a module declares `hasTenant: true`, resolves a tenant
property, and does NOT list one of these operations in its `excludedOperations`. The error SHALL
identify the bounded context, the module, the tenant column, and the specific offending operation — not
a generic list — so the reader knows exactly what to exclude. Generation SHALL NOT emit the offending
vertical unscoped, and SHALL NOT silently drop tenant scoping from it.

This abort is independent of, and runs alongside, the "no tenant property" abort above: a module with
no tenant property at all is caught by that requirement first; a module that resolves a tenant property
but forgets to exclude one of these operations is caught by this one.

#### Scenario: hasTenant with getRaw not excluded aborts

- **GIVEN** a module schema declaring `hasTenant: true`, a resolved tenant property, and an
  `excludedOperations` list that does NOT contain `getRaw`
- **WHEN** generation runs for that module
- **THEN** generation SHALL abort with an error naming the bounded context, the module, the tenant
  column, and `getRaw`
- **AND** no resolver, controller or handler file SHALL be written for that module

#### Scenario: hasTenant with upsert not excluded aborts

- **GIVEN** a module schema declaring `hasTenant: true`, a resolved tenant property, `getRaw` listed in
  `excludedOperations`, and `upsert` NOT listed there
- **WHEN** generation runs for that module
- **THEN** generation SHALL abort with an error naming the bounded context, the module, the tenant
  column, and `upsert`
- **AND** no resolver, controller or handler file SHALL be written for that module

#### Scenario: hasTenant with both getRaw and upsert excluded proceeds

- **GIVEN** the same module with both `getRaw` and `upsert` listed in `excludedOperations`
- **WHEN** generation runs
- **THEN** generation SHALL complete and neither the `getRaw` nor the `upsert` vertical SHALL be emitted
  for that module

### Requirement: Generated backend imports carry an explicit ESM specifier declared at the call site

Every import and re-export the backend codegen templates emit with a relative or path-aliased target MUST carry an explicit specifier — `<path>.js` for a file and `<path>/index.js` for a barrel directory — and that full specifier MUST be declared at the template call site, never derived by `importManager`.

This is the generator side of the convention the `backend-nestjs-12-esm` capability requires of hand-written code: a module the CLI emits must compile under `nodenext` with no hand edit. It honors the framework's declaration rule — the YAML and the template declare, the generator never infers — so a template that wants a barrel says so by writing `/index.js`, and a template that wants a file says so by writing `.js`.

#### Scenario: A freshly generated module compiles with no hand edit

- **WHEN** `catalyst generate` emits a module into the backend and `pnpm --filter aurora-back build` runs
- **THEN** the build reports zero errors, and in particular no TS2307 naming a generated import

#### Scenario: A barrel target is spelled as a barrel

- **WHEN** a generated file imports another module's public surface, for example its `domain` barrel
- **THEN** the emitted line ends in `/index.js`, as in `from '@app/<bc>/<module>/domain/index.js'`

#### Scenario: A file target is spelled as a file

- **WHEN** a generated file imports a specific artifact, for example a repository or a field-schema
- **THEN** the emitted line ends in `.js`, as in `from '@app/<bc>/<module>/domain/<x>.repository.js'`

#### Scenario: A bare package specifier is untouched

- **WHEN** a generated file imports from `@aurorajs.dev/core-back`, `@nestjs/common` or any other package
- **THEN** the emitted specifier is the bare package name with no extension and no `/index.js` suffix

#### Scenario: A literal relative re-export is explicit too

- **WHEN** a template emits a literal re-export such as `export * from './domain'`
- **THEN** the emitted line names `'./domain/index.js'`

#### Scenario: The import formatter infers nothing

- **WHEN** `importManager` is called with two import statements whose paths differ only in their suffix, one ending `/index.js` and one ending `.js`
- **THEN** it groups, deduplicates and sorts them exactly as it does today and emits each path verbatim, adding, removing or rewriting no suffix

#### Scenario: A call site that omits the suffix is a defect the emitted code exposes

- **WHEN** a template call site passes a path with no explicit suffix
- **THEN** the emitted file fails `pnpm --filter aurora-back build` at that line, rather than being repaired by the generator or by a runtime resolver

### Requirement: A relation-typed DTO property is wrapped so its decorator metadata is not a class reference

Every DTO property whose type is another generated DTO class (a to-one relation, an array element of a to-many relation, or a nested create/update DTO) MUST be declared as `WrapperType<X>` (imported from `@aurorajs.dev/core-back`), never as a direct reference to the class `X`. This applies regardless of whether the two DTO classes happen to import each other today: the generator declares the wrapper for every relation-typed property unconditionally, because deciding which ones currently sit in a cycle would be the generator inferring intent instead of a template stating it (golden rule 1).

A DTO with no relation-typed property carries no `WrapperType` import — the wrapper import is declared only when at least one property in that file needs it.

#### Scenario: Every relation-typed DTO property is emitted wrapped

- **WHEN** a module's schema declares a many-to-one, one-to-many, many-to-many, one-to-one or pivot relationship and its DTO is generated
- **THEN** the corresponding property is emitted as `<name>?: WrapperType<<Target>Dto>;` for a to-one relation and `<name>?: WrapperType<<Target>Dto>[];` for a to-many relation, and the file imports `WrapperType` from `@aurorajs.dev/core-back`

#### Scenario: The emitted `design:type` for a wrapped property is not a class reference

- **WHEN** a generated DTO carrying a `WrapperType`-wrapped property is compiled with `emitDecoratorMetadata` enabled and the emitted JavaScript is inspected
- **THEN** the property's `__metadata("design:type", ...)` argument is `Object` (or `Array` for the array form), never the target DTO's class

#### Scenario: A regenerated relation DTO is byte-identical to the checked-in one

- **WHEN** `catalyst generate` regenerates a module whose DTOs already carry wrapped relation properties, with no hand customization pending
- **THEN** the regenerated DTO file is byte-identical to the file already committed

#### Scenario: A module with no relations imports no wrapper

- **WHEN** a module's schema declares no relationship property
- **THEN** its generated DTO does not import `WrapperType`

### Requirement: The scaffold the CLI distributes is the migrated backend

The scaffold tree at `packages/cli/src/templates/backend/application/` MUST stay byte-identical to `backend/` after the migration, regenerated by `scripts/packager/monorepo.mjs` and never hand-edited.

A newly scaffolded application therefore starts on NestJS 12, native ESM, Vitest and oxlint, with no Jest configuration and no ESLint configuration to remove.

#### Scenario: The drift gate passes

- **WHEN** `.github/workflows/cli-template-drift-check.yml` runs on the pull request
- **THEN** it reports no difference between the committed mirror and what the packager emits from the migrated `backend/`

#### Scenario: The scaffolded manifest carries the new toolchain

- **WHEN** `packages/cli/src/templates/backend/application/package.json` is read
- **THEN** it declares `"type": "module"`, its `test` script invokes Vitest, its `lint` script invokes oxlint, and it carries no `jest` block

#### Scenario: The scaffold carries no Jest configuration file

- **WHEN** `packages/cli/src/templates/backend/application/` is listed recursively
- **THEN** it contains no `jest-e2e.json`, no `jest-global-setup.ts` and no `eslint.config.mjs`
- **AND** it contains the Vitest unit and e2e configurations at the same paths `backend/` carries them

### Requirement: A layer-qualified exclusion splits `@api` from `@app` emission

The backend generator SHALL decide the layer of every operation artifact from its location and kind: a REST controller or REST DTO under `src/@api/` belongs to the `rest` layer, a resolver or the operation's query or mutation field in the module SDL belongs to the `graphql` layer, and an artifact under `src/@app/` belongs to the `app` layer. The `api` layer is the shorthand of `rest` plus `graphql`. An artifact SHALL be suppressed only when its operation is excluded from ITS layer. The same decision SHALL govern the file walk (which files are written), the `@api` and `@app` module barrels (which classes are exported and registered), and the module SDL (which mutation or query field is declared), so a file that is not written is never exported, registered or declared.

Excluding `rest` SHALL remove the operation's controllers and REST DTOs and their barrel entries and module registration, and SHALL keep its resolvers and SDL fields. Excluding `graphql` SHALL remove the operation's resolvers and SDL fields and their barrel entries and module registration, and SHALL keep its controllers.

The `app` layer SHALL cover the handler AND the service of the operation together. The handler is the application use case (schema sanitizing, event emission), not an API piece, so `[api]`, `[rest]` and `[graphql]` keep it and `[app]` removes it with the service.

Excluding the `graphql` layer (directly or through `api`) of `create` SHALL NOT remove the `<Bc>Create<Mod>Input` type from the module SDL: the kept `@app` create service imports it from `@api/graphql`. SDL input and output types that the `@app` layer imports stay emitted whatever the excluded layers.

#### Scenario: Public create excluded, internal create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create controller and resolver (and their specs) are not written
- **AND** the `<Bc><Mod>ApiControllers` and `<Bc><Mod>ApiResolvers` barrel arrays do not reference them
- **AND** the module SDL declares no `<bc>Create<Mod>` mutation but still declares `<Bc>Create<Mod>Input`
- **AND** the `@app` create handler and service are written and exported by the `@app` module barrel and its bounded-context arrays

#### Scenario: REST excluded, GraphQL kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create controller and the REST create DTO (and their specs) are not written
- **AND** the `<Bc><Mod>ApiControllers` barrel array does not reference the controller
- **AND** the create resolver is written and registered, and the module SDL still declares the `<bc>Create<Mod>` mutation
- **AND** the `@app` create handler and service are written and exported

#### Scenario: GraphQL excluded, REST kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [graphql] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@api` create resolver (and its spec) is not written and the `<Bc><Mod>ApiResolvers` barrel array does not reference it
- **AND** the module SDL declares no `<bc>Create<Mod>` mutation but still declares `<Bc>Create<Mod>Input`
- **AND** the create controller and the REST create DTO are written and registered
- **AND** the `@app` create handler and service are written and exported

#### Scenario: Application create excluded, API create kept

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [app] }`
- **WHEN** the backend module codegen runs
- **THEN** the `@app` create handler and service are neither written nor exported
- **AND** the `@api` create controller and resolver are written and registered, exactly as declared

#### Scenario: Plain exclusion still removes the full vertical

- **GIVEN** a module whose `excludedOperations` contains the plain string `create`
- **WHEN** the backend module codegen runs
- **THEN** neither the `@api` create controller, REST DTO and resolver nor the `@app` create handler and service are written, exported or declared

### Requirement: An operation-exclusion guard is satisfied only by the full exclusion of the operation

Every generation-time guard that requires an operation to be excluded SHALL be satisfied only when that operation is excluded from EVERY layer it has — by a plain string, or by a qualified entry (or union of entries) listing all of its layers. A partial exclusion leaves part of the operation's surface emitted, and the guards protect against exactly that surface. The guards covered are:

- a module declaring a masked (`secret` or `password`) property requires `getRaw` excluded;
- a tenant-scoped module (`hasTenant: true` with a resolved tenant property) requires `getRaw` and `upsert` excluded;
- a module declaring a `createOnly` property requires `upsert` excluded (see `create-only-property-semantics`).

Each guard SHALL keep its existing error message, remedy and abort-before-write behavior; a partially excluded operation SHALL trigger the same error as a non-excluded one.

#### Scenario: A tenant module with getRaw excluded only from the API still aborts

- **GIVEN** a tenant-scoped module whose `excludedOperations` contains `upsert` and `{ operation: getRaw, layers: [api] }`
- **WHEN** generation runs
- **THEN** generation aborts with the existing error naming the bounded context, the module, the tenant column and `getRaw`
- **AND** no file is written

#### Scenario: A qualified entry listing every layer satisfies the guard

- **GIVEN** a tenant-scoped module whose `excludedOperations` contains `upsert` and `{ operation: getRaw, layers: [api, app] }`
- **WHEN** generation runs
- **THEN** the guard is satisfied and neither the `getRaw` nor the `upsert` vertical is emitted

#### Scenario: A masked module with getRaw excluded only from the application layer aborts

- **GIVEN** a module declaring a `secret` property whose `excludedOperations` contains `{ operation: getRaw, layers: [app] }`
- **WHEN** generation runs
- **THEN** generation aborts with the existing masked-property error naming the module, the property and the remedy

### Requirement: Read and by-id operations are excludable per layer

The operations `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById` SHALL each map their generated artifacts to the layers of the exclusion vocabulary: the REST controller to `rest`, the resolver and the query or mutation field in the module SDL to `graphql`, and the handler and service to `app`. The `create` operation SHALL map its REST DTO to its `rest` layer, in addition to the artifacts it already maps. Listing one of these operations in `excludedOperations` SHALL therefore suppress exactly the artifacts of the layers it is excluded from, and a plain string SHALL suppress every one of them.

#### Scenario: A paginate excluded from every transport keeps its handler

- **GIVEN** a module whose `excludedOperations` contains `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the backend module codegen runs
- **THEN** the `paginate` controller, resolver and SDL query field are not written, exported, registered or declared
- **AND** the `@app` `paginate` handler and service are written and exported

#### Scenario: A plain deleteById removes its whole backend vertical

- **GIVEN** a module whose `excludedOperations` contains the plain string `deleteById`
- **WHEN** the backend module codegen runs
- **THEN** the `deleteById` controller, resolver, SDL mutation field, `@app` handler and service are not written, exported, registered or declared

#### Scenario: A by-id read excluded from REST only

- **GIVEN** a module whose `excludedOperations` contains `{ operation: findById, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the `findById` controller is not written or registered
- **AND** the `findById` resolver, SDL query field, handler and service are written and kept

#### Scenario: The create REST DTO follows the rest layer

- **GIVEN** a module whose `excludedOperations` contains `{ operation: create, layers: [rest] }`
- **WHEN** the backend module codegen runs
- **THEN** the REST DTO of `create` is not written

### Requirement: The generated field schema describes auto-increment properties as read-only scalars

Every generated `*.field-schema.ts` SHALL contain one scalar entry per auto-increment property of the
aggregate (for example `rowId`), with its declared type and `readOnly: true`, so the field schema lists
every queryable column of the aggregate. Adding the entry SHALL NOT change what any read returns or
what any write accepts for that property: it is never client-writable, and it reads as it did before.

#### Scenario: rowId appears as a read-only scalar

- **GIVEN** an aggregate declaring `rowId` with `type: bigint` and `autoIncrement: true`
- **WHEN** its module is generated
- **THEN** its field schema SHALL contain a `rowId` entry of type `bigint` with `readOnly: true`

#### Scenario: A tenant-scoped read can sort by rowId

- **GIVEN** a `hasTenant: true` aggregate generated with that entry
- **WHEN** a caller sends `order: [{ field: 'rowId', dir: 'desc' }]`
- **THEN** the request SHALL be processed, not rejected as an unknown key

#### Scenario: Reads and writes are unchanged for rowId

- **WHEN** a record is read, created or updated through the generated endpoints after the entry is added
- **THEN** the `rowId` value returned SHALL equal the one returned before the change, and no write
  payload SHALL be able to set it

### Requirement: A relationship can be declared traversable in a tenant-scoped read

The module YAML SHALL accept an optional boolean `traversableInTenantScope` inside a property's
`relationship` block. `true` declares that a tenant-scoped read of this aggregate may cross that relation
one hop; absent or `false` declares nothing. The key SHALL be part of `aurora-2.0.json` in the
`aurora-json-schema` repository as a backward-compatible addition to `relationshipDefinition`, with a
`description` stating the one-hop semantics and that the target is not tenant-scoped by it, a positive
fixture using it, and a negative fixture with a non-boolean value. The generator SHALL NOT infer the
declaration from any other key, from the target having a tenant column, or from another module's flags.

#### Scenario: The grammar accepts the key

- **WHEN** a YAML declares `relationship.traversableInTenantScope: true` on a many-to-one property
- **THEN** it SHALL validate against `aurora-2.0.json`

#### Scenario: The grammar rejects a non-boolean value

- **WHEN** a YAML declares `relationship.traversableInTenantScope: 'yes'`
- **THEN** it SHALL NOT validate against `aurora-2.0.json`

#### Scenario: Nothing is traversable unless declared

- **GIVEN** a `hasTenant: true` aggregate whose relationships carry no `traversableInTenantScope`
- **WHEN** its read endpoints are generated
- **THEN** every emitted tenant read decorator SHALL declare no traversable relation

### Requirement: The tenant read decorator is emitted with the field schema, the declared relations and every statement position

Wherever the generator emits `@TenantConstraint` — the standard read and write endpoints of the `@api`
layer, the aggregation endpoints, and the `additionalApis` controllers and resolvers of a `hasTenant: true`
module — the emitted decorator SHALL carry, besides the arguments it carries today:

- the aggregate's own field schema, imported through the module's domain barrel (HR-BARRELS-004);
- the names of the relations declared `traversableInTenantScope: true`, spelled exactly as the
  aggregate's field schema names them, or an empty list when none is declared;
- the positional index of the caller's query statement in the signature it just generated, or an explicit
  "none" when that signature has no query argument;
- for `sum`, `max` and `min`, the positional index of the aggregated field argument.

All positions SHALL come from the generator's own knowledge of the signature it emitted, never from a
runtime inspection of the arguments.

#### Scenario: Declared relations are emitted by their field-schema names

- **GIVEN** a `hasTenant: true` aggregate declaring `traversableInTenantScope: true` on the relationships
  whose field-schema relation names are `tenant`, `businessPartner` and `account`
- **WHEN** its paginate endpoint is generated
- **THEN** the emitted decorator SHALL list exactly those three names and the aggregate's field schema

#### Scenario: A signature without a query argument declares none

- **WHEN** a `hasTenant: true` `find-by-id`, `update-by-id` or `delete-by-id` endpoint is generated
- **THEN** the emitted decorator SHALL declare that there is no query statement argument

#### Scenario: A bulk write declares its query position

- **WHEN** a `hasTenant: true` `update` endpoint is generated
- **THEN** the emitted decorator SHALL carry the index of its query statement argument

#### Scenario: An aggregation endpoint declares its field position

- **WHEN** a `hasTenant: true` `sum`, `max` or `min` endpoint is generated
- **THEN** the emitted decorator SHALL carry the index of the aggregated field argument

#### Scenario: Additional APIs of a tenant-scoped module carry the same arguments

- **WHEN** a query or mutation `additionalApis` entry of a `hasTenant: true` module is generated
- **THEN** its emitted `@TenantConstraint` SHALL carry the field schema, the declared relations and the
  statement positions of its own signature

### Requirement: A many-to-one relationship can declare referential actions

The module YAML SHALL accept two optional keys inside the `relationship` block of a `many-to-one`
property (including the columns of a pivot): `onDelete` and `onUpdate`. Each takes exactly one of
`cascade`, `restrict`, `no-action`, `set-null`, `set-default`. The keys SHALL take effect only when
the same relationship declares `avoidConstraint: false`; with `avoidConstraint: true` they declare
nothing. The generator SHALL NOT infer either key from any other key, from the relationship being a
pivot column, or from another module's declaration (the YAML declares; the framework never infers).

Both keys SHALL be part of `aurora-2.0.json` in the `aurora-json-schema` repository as a
backward-compatible addition to `relationshipDefinition`, each with a `description` stating the five
values, that they apply only when `avoidConstraint` is `false`, and that absence means the database
default (`NO ACTION`); with a positive fixture using them and a negative fixture with a value outside
the five.

The Sheets sync SHALL treat both keys as owned by the YAML: no sheet column carries them, a `diff`
SHALL NOT report them as a difference, and a pull SHALL leave them as the YAML declares them.

#### Scenario: The grammar accepts the five values

- **WHEN** a YAML declares `relationship.onDelete: cascade` and `relationship.onUpdate: set-null` on a
  many-to-one property
- **THEN** it SHALL validate against `aurora-2.0.json`

#### Scenario: The grammar rejects an unknown value

- **WHEN** a YAML declares `relationship.onDelete: delete`
- **THEN** it SHALL NOT validate against `aurora-2.0.json`

#### Scenario: A pivot declares nothing unless written

- **GIVEN** a many-to-many pivot whose columns declare `avoidConstraint: false` and no `onDelete`
- **WHEN** the pivot is generated
- **THEN** no referential action SHALL be emitted for its columns

#### Scenario: The Sheets diff is blind to the keys

- **GIVEN** a YAML property whose relationship declares `onDelete: cascade` and the same property
  read from the sheet without it
- **WHEN** `catalyst sheets diff` compares them
- **THEN** it SHALL report no difference for that property

### Requirement: Additional-API artifacts are emitted per declared layer

The backend generator SHALL decide every artifact of an `additionalApis` entry from the entry's resolved `excludedLayers`: the REST controller belongs to the `rest` layer, the resolver and the entry's query or mutation field in the module SDL belong to the `graphql` layer, and the `@app` handler belongs to the `app` layer. An artifact SHALL be suppressed only when its OWN layer is excluded. The same decision SHALL govern the file walk (which files are written), the `@api` module barrel (which controllers and resolvers are imported, exported and registered), the `@app` module barrel (which handlers are imported, exported and registered) and the module SDL (which additional-API field is declared), so a file that is not written is never exported, registered or declared.

The existing `excludedFiles` gate on these artifacts SHALL stay in force: an artifact is emitted only when both its layer is not excluded AND its path is not listed in `excludedFiles`.

When every additional API of a kind (`query` or `mutation`) is excluded from `graphql` and the module emits no standard operation of that kind, the module SDL SHALL NOT declare an empty `type Query` or `type Mutation` block, following the same rule that already decides whether those blocks are emitted.

A module whose `additionalApis` declare no `excludedLayers` SHALL generate byte-identical backend output.

#### Scenario: A REST-only additional API

- **GIVEN** a module whose `additionalApis` contains a `mutation` entry `iam/user/forgot-password` with `excludedLayers: [graphql, ui]`
- **WHEN** the backend module codegen runs
- **THEN** the `iam-forgot-password-user.controller.ts` controller is written and registered in the `<Bc><Mod>ApiControllers` barrel array
- **AND** the `iam-forgot-password-user.resolver.ts` resolver is not written and the `<Bc><Mod>ApiResolvers` barrel array does not reference it
- **AND** the module SDL declares no `iamForgotPasswordUser` mutation field
- **AND** the `@app` forgot-password handler is written and exported by the `@app` module barrel

#### Scenario: A GraphQL-only additional API

- **GIVEN** a module whose additional API declares `excludedLayers: [rest]`
- **WHEN** the backend module codegen runs
- **THEN** its controller is neither written nor registered
- **AND** its resolver is written and registered, its SDL field is declared and its `@app` handler is written and exported

#### Scenario: An additional API excluded from the application layer

- **GIVEN** a module whose additional API declares `excludedLayers: [app]`
- **WHEN** the backend module codegen runs
- **THEN** its `@app` handler is neither written nor exported
- **AND** its controller, resolver and SDL field are emitted exactly as declared

#### Scenario: The SDL drops an emptied operation block

- **GIVEN** a module that emits no standard mutation and whose only `mutation` additional APIs all declare `graphql` in `excludedLayers`
- **WHEN** the backend module codegen runs
- **THEN** the module SDL declares no `type Mutation` block

#### Scenario: excludedFiles still gates a kept layer

- **GIVEN** a module whose additional API declares `excludedLayers: [graphql]` and whose `excludedFiles` lists that entry's controller
- **WHEN** the backend module codegen runs
- **THEN** neither the controller nor the resolver is written or registered
- **AND** the `@app` handler is written and exported

#### Scenario: No excludedLayers, no change

- **GIVEN** a module whose `additionalApis` declare no `excludedLayers`
- **WHEN** the backend module codegen runs
- **THEN** every emitted backend file is byte-identical to the output of the generator before this change

### Requirement: A module opts in to MCP exposure in its YAML

A module SHALL be exposed through MCP only when its `*.module.yaml` declares the module-level flag
`hasMcp: true`. The flag SHALL be a literal boolean, or the load SHALL fail naming the module. The generator
SHALL never set it, nor infer it from a related module. A module declaring it while excluding its `paginate`
operation SHALL fail generation before any file is written, naming the module.

#### Scenario: Non-boolean flag
- **WHEN** a module declares `hasMcp: "yes"`
- **THEN** `catalyst generate back module` fails at load, naming the module and the flag

#### Scenario: Paginate excluded
- **WHEN** a module declares `hasMcp: true` and lists `paginate` in `excludedOperations`
- **THEN** generation fails before writing any file, naming the module

#### Scenario: Parent flag does not reach children
- **GIVEN** `hasMcp: true` on a parent module and no flag on its child module
- **WHEN** both are generated
- **THEN** only the parent's field schema carries descriptions and an MCP module entry

### Requirement: The field schema of a flagged module carries property descriptions

For a module declaring `hasMcp: true`, every scalar entry of its generated aggregate field schema SHALL carry
`description` with the YAML property description, escaped as a string literal. Without the flag, the
generated field schema SHALL be byte-identical to the output before this change. Relation entries SHALL NOT
carry a description.

#### Scenario: Flagged module
- **GIVEN** `blueprint/iam/account.module.yaml` with `hasMcp: true`
- **WHEN** the module is generated
- **THEN** the `type` entry of `IamAccountFieldSchema` carries the YAML description of `type` and its enum options `USER`, `SERVICE`

#### Scenario: Unflagged module unchanged
- **WHEN** a module without `hasMcp` is regenerated
- **THEN** its `*.field-schema.ts` has no `description` key and no other difference from the previous output

#### Scenario: Description with quotes and line breaks
- **WHEN** a flagged property's description contains a single quote and a line break
- **THEN** the emitted file compiles and the runtime value equals the YAML text

### Requirement: A flagged module emits and registers its MCP module entry

For a module declaring `hasMcp: true`, its generated field-schema file SHALL also export an MCP module entry
holding the identifier `<bc>/<module>`, the YAML module description, the aggregate name, the read permission
`<bc>.<module>.get` and the GraphQL paginate operation name. The entry SHALL be registered beside the
field-schema registration: project modules in `project.composition.ts`, package modules in the generated
field-schema composition file. Dropping the flag SHALL remove the entry.

#### Scenario: Entry content and registration
- **GIVEN** a project module `fixture/item` with `hasMcp: true`
- **WHEN** it is generated
- **THEN** its field-schema file exports an entry with `fixture/item`, its description, permission `fixture.item.get` and its paginate operation
- **AND** the entry is registered in `project.composition.ts`, so `list_resources` can return it

#### Scenario: Package module
- **GIVEN** an installed package whose module YAML, as copied into `blueprint/<bc>/` by the render, declares `hasMcp: true`
- **WHEN** the project is rendered
- **THEN** the generated field-schema composition file imports and registers that module's entry ahead of the project entries
- **AND** a package module whose YAML lacks the flag registers none, and the package manifest carries no flag of its own

#### Scenario: Flag removed
- **GIVEN** a registered module whose YAML drops `hasMcp: true`
- **WHEN** it is regenerated
- **THEN** neither the entry nor its registration exists

### Requirement: Only an audited module's repository receives the audit writer

The generated repository (and its i18n and custom-field-value companions) SHALL inject `AuditingWriter` and declare the module's audit configuration only when the module declares `auditing.isActive: true`. A repository of a non-audited module SHALL reference neither `AuditingWriter` nor `AuditingRunner`, with one exception: the repository of a non-audited parent that owns an audited many-to-many pivot SHALL inject `AuditingWriter` to record the pivot links (design D3).

#### Scenario: Audited module

- **GIVEN** a module with `auditing: { isActive: true }`
- **WHEN** its backend is generated
- **THEN** the repository constructor injects `AuditingWriter` and the repository declares its audit configuration

#### Scenario: Non-audited module

- **GIVEN** a module without an `auditing` block that owns no audited pivot
- **WHEN** its backend is generated
- **THEN** the repository file contains no `AuditingWriter` and no `AuditingRunner`

### Requirement: The generated audit configuration lists the effective excluded and masked fields

The audit configuration emitted in an audited repository SHALL list the declared `excludedFields`, and as masked fields the union of the declared `maskedFields` and every property typed `secret`, `password` or `encrypted`, minus the excluded ones, in YAML property order.

#### Scenario: Declared and typed masked fields are merged

- **GIVEN** an audited module with a `password` property `secret`, a property `iban` typed `encrypted` and `maskedFields: [cardNumber]`
- **WHEN** the repository is generated
- **THEN** its masked list holds `secret`, `iban` and `cardNumber`

#### Scenario: An excluded masked-type property stays excluded

- **GIVEN** an audited module with an `encrypted` property `token` listed in `excludedFields`
- **WHEN** the repository is generated
- **THEN** `token` is in the excluded list and not in the masked list

### Requirement: An audited pivot is recorded by its parent's link writes

When a many-to-many property's pivot declares `auditing.isActive: true`, the parent repository's generated link writes SHALL record each added and removed link through the audit writer, with the pivot's aggregate name.

#### Scenario: Parent of an audited pivot

- **GIVEN** `iam/role` whose pivot `IamPermissionRole` declares `auditing: { isActive: true }`
- **WHEN** `iam/role` is generated
- **THEN** the role repository's link hooks record the pivot links they insert and delete

### Requirement: Generated transports carry no request auditing metadata

Generated resolvers and controllers, CRUD and additional-API alike, SHALL NOT emit the `@Auditing()` parameter, the `AuditingMeta` type or `repositoryOptions: { auditing }`, whatever the module's `auditing` block declares.

#### Scenario: Update resolver of an audited module

- **GIVEN** a module with `auditing: { isActive: true }`
- **WHEN** its update-by-id resolver is generated
- **THEN** the resolver forwards `{ timezone }` as handler meta and contains no `Auditing` import
