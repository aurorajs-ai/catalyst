## ADDED Requirements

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
