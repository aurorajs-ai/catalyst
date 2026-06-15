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

