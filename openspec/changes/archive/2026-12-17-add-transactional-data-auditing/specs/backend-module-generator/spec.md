# Spec Delta

## ADDED Requirements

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
