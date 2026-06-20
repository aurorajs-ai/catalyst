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

#### Scenario: create handler emits payload before account

- **WHEN** a `hasTenant: true` module generates its create handler
- **THEN** the `main()` signature lists `payload` before `account: IamAccountResponse`, and the handler retains `@ApplySchema(<Aggregate>FieldSchema)` in array form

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

### Requirement: Array-form `@ApplySchema` is preserved without `payloadIndex`

Generated write handlers SHALL keep `@ApplySchema(<Aggregate>FieldSchema)` in
array form and MUST NOT emit a `payloadIndex` option. With the payload at
positional index 0 (per the payload-first ordering), the array form's default
`payloadIndex` of 0 sanitizes and validates the payload correctly.

#### Scenario: handler keeps array-form ApplySchema

- **WHEN** a `hasTenant: true` write handler is generated
- **THEN** it emits `@ApplySchema(<Aggregate>FieldSchema)` and contains no `payloadIndex` token

#### Scenario: bulk create handler sanitizes the payload array

- **WHEN** a `hasTenant: true` module generates its create-bulk handler whose payload is typed `...Input[]`
- **THEN** the payload array is the first non-account argument of `main()`, so the array-form `@ApplySchema` operates on the payload array rather than on the account

### Requirement: Method-level tenant decorators are unaffected by the reorder

Generated write endpoints SHALL keep their method-level `@TenantPolicy()`
decorator in place after the argument reorder. These decorators read the
request rather than a positional argument and are not moved by the payload-first
change.

#### Scenario: write resolver keeps TenantPolicy

- **WHEN** a `hasTenant: true` write resolver is generated
- **THEN** `@TenantPolicy()` is still emitted as a method decorator on `main()`

### Requirement: Additional-api mutation scaffold emits payload-first; query branch unchanged

The additional-api generator SHALL emit the mutation (`!isQuery`) scaffold with
the payload before the account, so a developer who later adds `@ApplySchema`
gets correct sanitization by default. The query (`isQuery`) branch, which has no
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

The generator SHALL emit an `@app` Handler for `sum`, `max`, and `min` (which today expose only a service), so each aggregation resolver and controller can inject a Handler exactly as `paginate` does. The handler `main()` SHALL accept the `column`/`field` argument at positional index 0 (so it is stable regardless of `hasTenant`), followed — when the module's `hasTenant` flag is set — by `account: IamAccountResponse`, then `queryStatement`, `constraint`, and `handlerMeta`, and SHALL delegate to the existing service passing `column` and the trailing query arguments. Consistent with `count`/`paginate`, the `account` parameter SHALL NOT be forwarded to the service.

#### Scenario: sum handler is generated and delegates to the service

- **WHEN** a non-tenant aggregate that does not exclude `sum` is generated
- **THEN** `@app/<module>/application/sum/<bc>-sum-<module>.handler.ts` is emitted, injects `<Bc>Sum<Module>Service`, and its `main(column, queryStatement?, constraint?, handlerMeta?)` calls `this.sumService.main(column, queryStatement, constraint, handlerMeta)`

#### Scenario: tenant-aware sum handler accepts account after column

- **WHEN** a `hasTenant` aggregate that does not exclude `sum` is generated
- **THEN** the handler imports `IamAccountResponse`, its `main()` signature is `main(column, account: IamAccountResponse, queryStatement?, constraint?, handlerMeta?)` with `column` at index 0, and `account` is NOT passed to the service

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

When the module's `hasTenant` flag is set, each aggregation resolver and controller SHALL emit the same tenant plumbing as `paginate`: the resolver applies `@TenantConstraint()` and a `@CurrentAccount() account: IamAccountResponse` parameter, and the dispatch passes `account` to `handler.main(...)`. For `count` the dispatch is `handler.main(account, query, constraint, meta)`; for `sum`/`max`/`min` it is `handler.main(field, account, query, constraint, meta)` — `field` stays at index 0. Non-tenant modules emit no `account` parameter and no `@TenantConstraint()`/`@CurrentAccount()`.

#### Scenario: tenant count resolver passes account

- **WHEN** a `hasTenant` aggregate generates the count resolver
- **THEN** the resolver carries `@TenantConstraint()` and `@CurrentAccount() account: IamAccountResponse`, and dispatches `this.handler.main(account, queryStatement, constraint, {...})`

#### Scenario: tenant sum resolver passes field before account

- **WHEN** a `hasTenant` aggregate generates the sum resolver
- **THEN** the dispatch is `this.handler.main(field, account, queryStatement, constraint, {...})` with `field` first

#### Scenario: non-tenant aggregation endpoint emits no account

- **WHEN** a non-tenant aggregate generates any aggregation resolver or controller
- **THEN** no `account` parameter, `@CurrentAccount()`, or `@TenantConstraint()` is emitted

