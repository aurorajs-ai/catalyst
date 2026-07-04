# drizzle-auditing Specification

## Purpose

Drizzle auditing re-implements `aurora-core-back`'s audit trail as explicit calls in the Drizzle repository write paths (create/insert/update/delete/upsert), because Drizzle has no lifecycle hooks to decorate the way Sequelize's `@Auditable` wires nine lifecycle hooks to `SequelizeAuditingAgent`. A `DrizzleAuditingAgent`, invoked directly from the base repository, replaces that hook-based wiring while preserving the exact audit event shape consumers rely on today: the same `AuditingSideEffectEvent` values, the same `auditableId`, and `oldValue`/`newValue` computed as `Obj.diff` deltas, delivered through `auditingRunner.create(...)`. Models without auditing metadata still emit no audit event, matching the Sequelize behavior of skipping unaudited models. Because Drizzle provides no `_previousDataValues`, the previous row state is obtained either by reading the row before the write or by recovering it from the write's `.returning()`, so update and delete audits still carry accurate prior values.

## Requirements

### Requirement: Auditing is explicit in the Drizzle write paths

Auditing SHALL be re-implemented as explicit calls in the Drizzle repository write paths (create/insert/update/delete/upsert), because Drizzle has no lifecycle hooks to decorate. A `DrizzleAuditingAgent` (invoked from the base repository) replaces the Sequelize `@Auditable` hook wiring.

#### Scenario: A write triggers an explicit audit call

- **WHEN** the Drizzle repository performs an audited create/update/delete/upsert
- **THEN** the write path explicitly invokes the auditing agent, and no Sequelize lifecycle hook is involved

#### Scenario: A non-audited write emits no audit event

- **WHEN** the repository performs a write for a model without auditing metadata
- **THEN** no audit event is emitted, matching the Sequelize behavior of skipping unaudited models

### Requirement: Audit event shape is preserved

The Drizzle auditing SHALL preserve the same audit event shape the Sequelize agent emits today: the same `AuditingSideEffectEvent` values, the `auditableId`, and `oldValue`/`newValue` computed as deltas via `Obj.diff`, delivered through `auditingRunner.create(...)`.

#### Scenario: An update emits old/new deltas via Obj.diff

- **WHEN** the repository updates a row
- **THEN** the audit event carries `AuditingSideEffectEvent.UPDATED` with `oldValue`/`newValue` computed as `Obj.diff` deltas, identical in shape to the Sequelize agent output

### Requirement: Previous state obtained without lifecycle hooks

The Drizzle auditing SHALL obtain the previous row state without `_previousDataValues` (which Drizzle does not provide), by reading the row before the write or relying on the write's `.returning()`, so update/delete audits still carry the prior values.

#### Scenario: An update captures the prior row values

- **WHEN** the repository updates a row that has auditing enabled
- **THEN** the previous values are read before the write (or recovered via `.returning()`) so the audit event's `oldValue` reflects the pre-update state
