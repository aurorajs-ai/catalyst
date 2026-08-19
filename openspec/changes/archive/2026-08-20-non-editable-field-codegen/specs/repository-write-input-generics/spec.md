## MODIFIED Requirements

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
