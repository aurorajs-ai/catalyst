# drizzle-auditing Specification

## Purpose

Drizzle auditing re-implements `aurora-core-back`'s audit trail as explicit calls in the Drizzle repository write paths (create/insert/update/delete/upsert), because Drizzle has no lifecycle hooks to decorate the way Sequelize's `@Auditable` wires nine lifecycle hooks to `SequelizeAuditingAgent`. A `DrizzleAuditingAgent`, invoked directly from the base repository, replaces that hook-based wiring while preserving the exact audit event shape consumers rely on today: the same `AuditingSideEffectEvent` values, the same `auditableId`, and `oldValue`/`newValue` computed as `Obj.diff` deltas, delivered through `auditingRunner.create(...)`. Models without auditing metadata still emit no audit event, matching the Sequelize behavior of skipping unaudited models. Because Drizzle provides no `_previousDataValues`, the previous row state is obtained either by reading the row before the write or by recovering it from the write's `.returning()`, so update and delete audits still carry accurate prior values.

## Requirements

### Requirement: Auditing is explicit in the Drizzle write paths

Auditing SHALL be re-implemented as explicit calls in the Drizzle repository write paths (create/insert/update/delete/upsert), because Drizzle has no lifecycle hooks to decorate. A `DrizzleAuditingAgent` (invoked from the base repository) replaces the Sequelize `@Auditable` hook wiring. Whether a write is audited SHALL be decided only by the repository's audit declaration, generated from the entity's YAML `auditing.isActive`; nothing the caller passes in the write options turns auditing on or off.

#### Scenario: A write triggers an explicit audit call

- **WHEN** the Drizzle repository of an audited entity performs a create/update/delete/upsert
- **THEN** the write path explicitly invokes the auditing agent, and no Sequelize lifecycle hook is involved

#### Scenario: A non-audited write emits no audit event

- **WHEN** the repository of an entity whose YAML does not declare `auditing.isActive: true` performs a write
- **THEN** no audit record is written and no transaction is opened on its behalf

#### Scenario: Every caller of an audited repository is recorded

- **GIVEN** an audited entity
- **WHEN** it is written from a resolver, an internal service, a queued job or a seeder
- **THEN** each of those writes leaves its audit record

### Requirement: Previous state obtained without lifecycle hooks

The Drizzle auditing SHALL obtain the previous row state without `_previousDataValues` (which Drizzle does not provide), by reading the row before the write or relying on the write's `.returning()`, so update/delete audits still carry the prior values. The previous-state read of an audited write SHALL run on the same transaction as the write.

#### Scenario: An update captures the prior row values

- **WHEN** the repository updates a row that has auditing enabled
- **THEN** the previous values are read before the write, on the write's transaction, so the audit record's `oldValue` reflects the pre-update state

### Requirement: One audit record per affected row with a per-column delta

Every audited write SHALL emit one record per affected row, carrying its event (`CREATED`, `BULK_CREATED`, `UPDATED`, `BULK_UPDATED`, `UPSERTED`, `DELETED`, `BULK_DELETED`) and its `auditableId` (null only for an aggregate without an `id`). `oldValue`/`newValue` SHALL hold only the columns that differ by deep equality, each with its whole value. Records are delivered through `AuditingWriter`.

#### Scenario: An update emits whole changed columns

- **GIVEN** a row whose jsonb column `settings` is `{ a: 1, b: 2 }` and whose `name` is `X`
- **WHEN** the repository updates only `settings` to `{ a: 1, b: 3 }`
- **THEN** the record carries `UPDATED`, `oldValue` `{ settings: { a: 1, b: 2 } }` and `newValue` `{ settings: { a: 1, b: 3 } }`
- **AND** `name` appears in neither value

#### Scenario: A bulk insert emits one record per row

- **WHEN** the repository inserts three rows in one call
- **THEN** three `BULK_CREATED` records are written, each with the `auditableId` of its own row and its row as `newValue`

#### Scenario: A bulk update and a bulk delete emit one record per affected row

- **WHEN** the repository updates or deletes several rows matched by a query statement
- **THEN** one `BULK_UPDATED` or `BULK_DELETED` record is written per affected row, each with its `auditableId`

#### Scenario: An upsert records the resulting row

- **WHEN** the repository upserts a row
- **THEN** one `UPSERTED` record is written with the row's `auditableId`, the resulting row as `newValue` and a null `oldValue`

#### Scenario: A bulk insert with a conflict target records only what it wrote

- **GIVEN** a bulk insert whose conflict target matches existing rows and whose conflict update fields are `name`
- **WHEN** the rows are new, the rows whose `name` differs are updated, and the rows whose `name` is equal are untouched
- **THEN** each new row yields one `BULK_CREATED` record and each row whose update field changed yields one `UPSERTED` record, both with a null `oldValue`
- **AND** a row whose update fields are all equal yields no record and is not written
- **AND** repeating the same bulk insert with identical values writes no record

#### Scenario: An update that changes nothing recordable writes no record

- **WHEN** an update changes only `updatedAt` or properties declared in `excludedFields`
- **THEN** no record is written

### Requirement: The audit record is written in the same transaction as the change

An audited write SHALL insert its audit records on the transaction of the entity write. When the caller passes a transaction, the write and the records SHALL join it; when it does not, the repository SHALL open one around the write, its previous-state read, its relation-link writes and the records.

#### Scenario: The caller's transaction is rolled back

- **GIVEN** a handler that opens a transaction, updates an audited entity and then throws
- **WHEN** the transaction is rolled back
- **THEN** neither the entity change nor its audit record is persisted

#### Scenario: A write without a caller transaction is atomic with its record

- **GIVEN** an audited write called without a transaction
- **WHEN** the insert of the audit record fails
- **THEN** the entity change is rolled back too and the error reaches the caller

### Requirement: The identity of a record comes from the request context

The actor, the impersonator, the tenant ids and the correlation id of every record SHALL be read from the request context. An audited write outside an open context SHALL fail with `RequestContextNotOpenError` before anything is written; the framework SHALL NOT substitute a default identity.

#### Scenario: Write outside a context

- **GIVEN** code that writes an audited entity with no request context open
- **WHEN** the write runs
- **THEN** it fails with `RequestContextNotOpenError` and the entity is not changed

#### Scenario: Write inside an anonymous context

- **GIVEN** an open context without an actor
- **WHEN** an audited entity is written
- **THEN** the record carries a null actor kind and id, and the write succeeds

#### Scenario: A write made while a token is issued carries the authenticated account

- **GIVEN** a `refresh_token`, `authorization_code` or `client_credentials` grant on the public token endpoint whose credential has been validated (for `client_credentials`: the client authenticated and exactly one active SERVICE account resolved)
- **WHEN** issuing the token rewrites the `dPermissions` snapshot of that account
- **THEN** the record carries actor kind `ACCOUNT` and the id of the account the credential names (the SERVICE account for `client_credentials`)
- **AND** a grant that fails validation, or resolves no or several accounts, sets no actor and writes nothing

### Requirement: Declared exclusions never reach the record

A property listed in the entity's `auditing.excludedFields` SHALL NOT appear in `oldValue` or `newValue` of any record, neither with its value nor as a changed key. `createdAt`, `updatedAt` and `deletedAt` SHALL be excluded on every audited entity.

#### Scenario: An excluded field changes together with another field

- **GIVEN** an entity declaring `excludedFields: [diagnosis]`
- **WHEN** an update changes `diagnosis` and `status`
- **THEN** the record carries `status` and no key `diagnosis`

### Requirement: Masked fields appear only as masked

A property listed in `auditing.maskedFields`, or typed `secret`, `password` or `encrypted`, SHALL appear in a record only with the literal value `"[masked]"`: on create and delete when it holds a value, and on update only when its stored value changed. A property in `excludedFields` SHALL be excluded even when its type is masked.

#### Scenario: A declared masked field changes

- **GIVEN** an entity declaring `maskedFields: [cardNumber]`
- **WHEN** an update changes `cardNumber`
- **THEN** the record carries `cardNumber: "[masked]"` in both `oldValue` and `newValue`

#### Scenario: A password property on create

- **WHEN** an audited entity with a `password` property is created
- **THEN** its `newValue` carries `password: "[masked]"` and never the hash or the clear value

#### Scenario: An unchanged masked field is not reported

- **WHEN** an update leaves a masked field untouched
- **THEN** the masked field appears in neither value

### Requirement: Relation links of an audited pivot are recorded with the parent write

When a many-to-many pivot declares `auditing.isActive: true`, the links the parent repository adds or removes in that pivot SHALL be recorded, on the parent write's transaction, as `BULK_CREATED` and `BULK_DELETED` records of the pivot aggregate, one per link.

#### Scenario: Role permissions are reassigned

- **GIVEN** a role with permissions `[p1, p2]` and an audited pivot `IamPermissionRole`
- **WHEN** the role is updated with permissions `[p2, p3]`
- **THEN** one `BULK_DELETED` record for the link to `p1` and one `BULK_CREATED` record for the link to `p3` are written with model name `IamPermissionRole`

### Requirement: Companion rows follow their module's declaration

The i18n and custom-field-value companion rows of a module SHALL be audited exactly when the module declares `auditing.isActive: true`, with the companion's own aggregate name as model name and the module's exclusion and masking applied to the columns they share.

#### Scenario: A translation of an audited module is updated

- **GIVEN** an audited module with `i18nStrategy: table`
- **WHEN** a translation row is updated
- **THEN** a record is written with the i18n companion's aggregate name as model name

#### Scenario: An encrypted custom field value

- **WHEN** a custom field value of type `ENCRYPTED` of an audited entity is written
- **THEN** its `valueEncrypted` column appears in the record only as `"[masked]"`
