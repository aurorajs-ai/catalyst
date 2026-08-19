# repository-write-input-generics Specification

## Purpose
Defines the type-level contract for write-input generics in the base Sequelize repository and all generated repositories and write services. After this capability the base class `SequelizeCatalystRepository` exposes three additional generics (`CreateInput`, `UpdateByIdInput`, `UpdateInput`) with backward-compatible defaults, generated repositories override post-write hooks with the correct input type (eliminating TS2416 for masked-field aggregates), and generated write services replace `payload: any` with the matching Create or Update input type. All changes are type-only and behavior-preserving with respect to existing masking and hashing logic.

## Requirements

### Requirement: Base repository exposes write-input generics with backward-compatible defaults

The base class `SequelizeCatalystRepository` SHALL expose three write-input generics — `CreateInput`, `UpdateByIdInput`, and `UpdateInput` — in addition to `ModelClass` and `Aggregate`, and each new generic MUST default to `Aggregate` so that existing two-argument subclasses keep compiling unchanged. Each write method and its post-write hook MUST be typed against the role it plays: `create`, `insert` (as `CreateInput[]`), and `upsert` against `CreateInput`; `updateById` against `UpdateByIdInput`; `update` and `updateAndIncrement` against `UpdateInput`. The read-side methods and the delete methods MUST remain typed against `Aggregate`.

#### Scenario: Existing two-argument subclass is unchanged

- **WHEN** a repository extends `SequelizeCatalystRepository<Model, ReadType>` with only two type arguments
- **THEN** `CreateInput`, `UpdateByIdInput`, and `UpdateInput` resolve to `ReadType`
- **AND** the repository compiles with no error and no behavior change relative to the single-generic base.

#### Scenario: Five-argument subclass binds each write generic independently

- **WHEN** a repository extends `SequelizeCatalystRepository<Model, ReadType, CreateInput, UpdateByIdInput, UpdateInput>` with five distinct type arguments
- **THEN** `createdAggregateHook`, `insertedAggregateHook`, and `upsertedAggregateHook` are typed against `CreateInput`
- **AND** `updatedByIdAggregateHook` is typed against `UpdateByIdInput`
- **AND** `updatedAggregateHook` and `updateAndIncrementAggregateHook` are typed against `UpdateInput`.

#### Scenario: Internal default closures still typecheck against the write generics

- **WHEN** the base `create` and `updateById` methods read `aggregate.id` in their default `finderQueryStatement` / `findArguments` closures
- **THEN** the access resolves on `CreateInput` / `UpdateByIdInput` without a cast
- **BECAUSE** every generated Create and UpdateById input declares `id: string` as required.

### Requirement: Generated repositories satisfy the write-hook contract with no TS2416 for masked-field aggregates

A generated repository that overrides a post-write hook with a write-input type MUST type-check under `tsc`, including aggregates that have a field masked on read (optional on read, required on create), with no TS2416 error. The override parameter type MUST match the base hook's generic exactly rather than relying on bivariant assignability.

#### Scenario: OAuthApplication create hook compiles

- **WHEN** `OAuthSequelizeApplicationRepository` extends the base with `OAuthCreateApplicationInput` as `CreateInput` and overrides `createdAggregateHook(aggregate: OAuthCreateApplicationInput, …)` to attach `aggregate.clientIds`
- **THEN** `tsc` reports no TS2416 at the override
- **AND** the `secret` field being optional on `OAuthApplication` but required on `OAuthCreateApplicationInput` no longer breaks the override (implements the type-safety side of BR-OAUTH-APPLICATION-001 without altering it).

#### Scenario: IamAccount create hook compiles with nested masked password

- **WHEN** `IamSequelizeAccountRepository` extends the base with `IamCreateAccountInput` as `CreateInput` and overrides `createdAggregateHook` to attach `aggregate.roleIds` and `aggregate.tenantIds`
- **THEN** `tsc` reports no TS2416 at the override
- **AND** the nested `user.password` masked on read does not break the override.

#### Scenario: Aggregate without a masked field still compiles

- **WHEN** a repository such as `OAuthSequelizeClientRepository` overrides a write hook with an input type that has no masked field
- **THEN** it continues to compile, as it did before the change.

### Requirement: Generated write services are typed by their corresponding Create or Update input

Every generated write-side service MUST type its repository-bound payload parameter with the corresponding Create or Update input type instead of `any`. The single-record create and upsert services MUST use `<Bc>Create<Module>Input`; the bulk create service MUST use `<Bc>Create<Module>Input[]`; the update-by-id service MUST use `<Bc>Update<Module>ByIdInput`; the bulk update and update-and-increment services MUST use `<Bc>Update<Modules>Input`. The declared parameter type MUST match the variable actually passed into the repository call.

For an aggregate that declares at least one property with `readonly: true`, each of those types is replaced by the internal service payload type derived from it — the same input intersected with the readonly properties as optional members, per `readonly-property-semantics`: `<Bc>Create<Module>Payload` for the create and upsert services (and `<Bc>Create<Module>Payload[]` for the bulk create service), `<Bc>Update<Module>ByIdPayload` for the update-by-id service, and `<Bc>Update<Modules>Payload` for the bulk update and update-and-increment services. The substitution is type-only and widening: the public input remains assignable to it, so handlers, resolvers and controllers are unaffected. For an aggregate with no readonly property nothing changes — no internal type is emitted and the services keep the public input types listed above.

#### Scenario: Create service replaces `payload: any`

- **WHEN** the create service template is regenerated for a module
- **THEN** the emitted service types its payload as `<Bc>Create<Module>Input` (or `<Bc>Create<Module>Input[]` for the bulk variant)
- **AND** no `payload: any` remains in the emitted service.

#### Scenario: Update-by-id and bulk-update services use the matching input

- **WHEN** the update-by-id, bulk-update, and update-and-increment service templates are regenerated
- **THEN** the update-by-id service types its payload as `<Bc>Update<Module>ByIdInput`
- **AND** the bulk-update and update-and-increment services type their payload as `<Bc>Update<Modules>Input`.

#### Scenario: i18n and upsert paths type the variable actually passed

- **WHEN** a service template (i18n or upsert path) passes a module-local variable other than `payload` into the repository call
- **THEN** the emitted parameter type matches that variable's shape
- **AND** the regenerated service type-checks against the repository's tightened generics.

#### Scenario: Aggregate with readonly properties types its services with the internal payload type

- **WHEN** the write service templates are regenerated for a module declaring at least one `readonly: true` property
- **THEN** the update-by-id service types its payload as `<Bc>Update<Module>ByIdPayload` and the create and upsert services as `<Bc>Create<Module>Payload`
- **AND** a call site passing an object literal that includes a readonly field alongside other fields type-checks.

#### Scenario: Aggregate without readonly properties keeps the public input types

- **WHEN** the write service templates are regenerated for a module with no `readonly: true` property
- **THEN** every service keeps typing its payload with the public Create or Update input
- **AND** no internal payload type is emitted for that module.

### Requirement: Masking and hashing behavior is preserved

The change MUST be type-only and behavior-preserving with respect to BR-OAUTH-APPLICATION-001; it MUST NOT alter how `secret` (or the nested `user.password`) is hashed on write, masked on read, or compared. No runtime data flow, decorator wiring, field-schema, or handler logic may change as a result of the generic split or the service typing.

#### Scenario: Secret stays hashed, masked, and compare-only after regeneration

- **WHEN** the affected modules are regenerated and the backend is type-checked
- **THEN** `OAuthApplication.secret` is still persisted bcrypt-hashed on write
- **AND** it is still masked to `undefined` on read and only compared, never returned legibly (per BR-OAUTH-APPLICATION-001).

#### Scenario: No new double cast is introduced

- **WHEN** the generated repositories adopt the five-argument extends clause
- **THEN** they continue to import the canonical input types from `@api/graphql` with no `as unknown as` double cast (HR-ACL-001 COMPLY).
