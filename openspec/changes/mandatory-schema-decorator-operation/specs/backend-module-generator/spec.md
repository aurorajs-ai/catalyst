## ADDED Requirements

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
rejected (see the change's design decisions): it would turn a pure filter into schema I/O, would
need cycle and depth handling, and would make a module's emitted code depend on files it does not
declare — so editing a child schema would silently change the parent's output. Emitting the
operation always removes the gap with no cross-schema resolution at all.

Additional-API handlers emit no `@ApplySchema` or `@Sanitize` decorator of any form, so the write
pipeline does not run for them and no operation applies. An additional API that must reject a
create-only property therefore carries that guard by hand, exactly as it carries every other rule it
needs; the generator makes no claim over a handler whose payload shape it does not own.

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

- **WHEN** an additional-API handler is generated for that same aggregate
- **THEN** it emits no `@ApplySchema` or `@Sanitize` decorator in any form, so the write pipeline does
  not run for it and no operation applies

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

## REMOVED Requirements

### Requirement: Array-form `@ApplySchema` is preserved without `payloadIndex`

**Reason**: The requirement's name and three of its five scenario names assert the array form
literally ("handler keeps array-form ApplySchema", "the other schema-declaring handlers of the same
aggregate keep the array form"). The decorator no longer accepts that form, so a generated handler
emitting it would not compile, and the requirement's central claim — that the object form is "exactly
ONE exception ... to two handlers only", gated by whether the aggregate declares a `createOnly`
property — is the gate this change removes. The requirement is replaced rather than edited.

**Migration**: Superseded by "Object-form `@ApplySchema` with an explicit operation, and no
`payloadIndex`" (ADDED above), which keeps the two guarantees that still hold — no `payloadIndex`
token is emitted, and additional-API handlers carry no schema decorator at all — and inverts the
form: every write handler emits the object form with an explicit operation, unconditionally. The
update handlers keep emitting `operation: 'update'` exactly as the retired requirement's exception
did; create and create-many now emit `operation: 'create'` and upsert emits `operation: 'update'`
where all three previously emitted the array form.
