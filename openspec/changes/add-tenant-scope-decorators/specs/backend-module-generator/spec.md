## ADDED Requirements

### Requirement: The tenant decorators are imported from the Catalyst core package

Every generated resolver and controller that emits `@TenantConstraint()` or `@TenantPolicy()` SHALL
import both symbols, and the type of the `@CurrentAccount()` parameter, from the Catalyst core package
specifier `@aurorajs.dev/core-back`. The generator SHALL NOT emit an import of `@api/iam/shared` nor of
`IamAccountResponse` from `@app/iam/account`: neither path resolves in a generated project, so the
emitted module does not compile.

The generated account parameter SHALL be typed by the structural account type the core package exports
for this purpose — a shape carrying the caller's derived tenant list — not by an IAM aggregate type. A
generated module therefore compiles without the `iam` bounded context being present.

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

### Requirement: A tenant-scoped module that does not exclude `getRaw` fails generation loudly

`getRaw`'s generated signature carries no `constraint` argument, so `@TenantConstraint()` has nothing
to scope it with — the endpoint would execute caller-supplied SQL completely unscoped by tenant.
Generation SHALL abort with a named error when a module declares `hasTenant: true`, resolves a tenant
property, and does NOT list `getRaw` in its `excludedOperations`. The error SHALL identify the bounded
context, the module, and the tenant column. Generation SHALL NOT emit the `getRaw` vertical unscoped,
and SHALL NOT silently drop tenant scoping from it.

This abort is independent of, and runs alongside, the "no tenant property" abort above: a module with
no tenant property at all is caught by that requirement first; a module that resolves a tenant property
but forgets to exclude `getRaw` is caught by this one.

#### Scenario: hasTenant with getRaw not excluded aborts

- **GIVEN** a module schema declaring `hasTenant: true`, a resolved tenant property, and an
  `excludedOperations` list that does NOT contain `getRaw`
- **WHEN** generation runs for that module
- **THEN** generation SHALL abort with an error naming the bounded context, the module, and the tenant
  column
- **AND** no resolver, controller or handler file SHALL be written for that module

#### Scenario: hasTenant with getRaw excluded proceeds

- **GIVEN** the same module with `getRaw` listed in `excludedOperations`
- **WHEN** generation runs
- **THEN** generation SHALL complete and no `getRaw` vertical SHALL be emitted for that module

## MODIFIED Requirements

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

The `account` parameter SHALL be typed by the structural account type exported from
`@aurorajs.dev/core-back`, not by `IamAccountResponse` — a type that resolves in no generated project.

#### Scenario: create handler emits payload before account

- **WHEN** a `hasTenant: true` module generates its create handler
- **THEN** the `main()` signature lists `payload` before the account parameter, typed by the structural
  account type from `@aurorajs.dev/core-back`, and the handler retains `@ApplySchema(<Aggregate>FieldSchema)` in array form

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

### Requirement: Tenant-aware aggregation endpoints thread the account

When the module's `hasTenant` flag is set, each aggregation resolver and controller SHALL emit the same tenant plumbing as `paginate`: the resolver applies `@TenantConstraint()` with the aggregate's measured tenant arguments and a `@CurrentAccount() account` parameter typed by the structural account type from `@aurorajs.dev/core-back`, and the dispatch passes `account` to `handler.main(...)`. For `count` the dispatch is `handler.main(account, query, constraint, meta)`; for `sum`/`max`/`min` it is `handler.main(field, account, query, constraint, meta)` — `field` stays at index 0. Non-tenant modules emit no `account` parameter and no `@TenantConstraint()`/`@CurrentAccount()`.

Because the constraint argument sits at a different positional index in `count` than in `sum`/`max`/`min`, the emitted `@TenantConstraint()` SHALL declare the constraint index and the account index of the signature it is attached to, rather than relying on a single default that cannot be right for both.

#### Scenario: tenant count resolver passes account

- **WHEN** a `hasTenant` aggregate generates the count resolver
- **THEN** the resolver carries `@TenantConstraint()` with the aggregate's tenant arguments and a `@CurrentAccount() account` parameter typed by the structural account type, and dispatches `this.handler.main(account, queryStatement, constraint, {...})`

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
