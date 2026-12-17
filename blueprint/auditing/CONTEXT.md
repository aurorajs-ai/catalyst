# Auditing

## Purpose

Audit trail of the data changes made through audited repositories. A write and its audit record commit or roll back together, so a record never exists without its change and a change never exists without its record. The bounded context also declares an HTTP communication log (`http-communication`), described below.

## Modules

| Module | Responsibility |
|--------|----------------|
| data-change | Immutable audit log of data changes. One record per affected row: who (`actorKind`, `actorId`, `impersonatedBy`, `tenantIds`), what (`modelPath`, `modelName`, `auditableId`, `event`), when (`createdAt`), which request (`correlationId`) and the before/after values of the changed columns (`oldValue`, `newValue`). |
| http-communication | Declared in the blueprint but not built: it has no backend and no screen, and nothing writes to it. HTTP communication monitoring is a later priority (P3). |

## Key Business Rules

- **Same transaction**: an audited write, its pre-read, its aggregate hook and its records run on one transaction. A failure of the record insert aborts the change.
- **Immutable records**: every property of `data-change` is read-only and every write operation is excluded from the API. There is no update, no delete and no rollback of a record.
- **Events**: `CREATED`, `BULK_CREATED`, `UPDATED`, `BULK_UPDATED`, `UPSERTED`, `DELETED` and `BULK_DELETED`. A bulk write produces one record per row; a link inserted or removed in an audited many-to-many pivot is recorded as `BULK_CREATED` or `BULK_DELETED` under the pivot aggregate name.
- **Delta**: an update records only the columns that changed, each whole (a jsonb or array column appears complete on both sides). An update whose delta is empty records nothing. `UPSERTED` has no pre-read, so its `oldValue` is null.
- **Exclusion and masking**: the YAML of the audited entity declares `auditing.excludedFields` (never recorded) and `auditing.maskedFields` (recorded as `[masked]`). Properties of type `secret`, `password` and `encrypted` are always masked; `createdAt`, `updatedAt` and `deletedAt` are always excluded.
- **Identity**: the actor, impersonator, tenants and correlation id come from the request context. A write outside a request context fails with `RequestContextNotOpenError`; a boot-time or scheduled writer of an audited entity opens a system context first.
- **Present need only**: the record holds no request body, IP or user agent.

## Main Flows

1. **Record a change**: audited repository write -> pre-read on the transaction -> write -> aggregate hook -> the agent builds the records (delta, exclusion, masking, identity) -> `AuditingWriter` inserts them on the same transaction.
2. **Read the history**: a reader with the `auditing.dataChange.get` permission lists the records and filters by entity (`modelName`, `auditableId`), ordered by `createdAt`; the composite index `(modelName, auditableId, createdAt)` serves that query.

## Dependencies

- **Uses**: the request context of core-back (actor, tenants, correlation id).
- **Used by**: every bounded context with an entity declaring `auditing: { isActive: true }`, through the `AuditingWriter` port bound by this bounded context.

## Technical Notes

- **No self-auditing**: `data-change` declares no `auditing` block, so its own inserts are not audited.
- **JSONB values**: `oldValue` and `newValue` are jsonb keyed by property name.
- **System actors**: `actorId` is a varchar because a system actor's id is a declared name, not a UUID.
- **Tenants**: `tenantIds` is NOT NULL with an empty-array default; a NULL element inside `uuid[]` breaks the GraphQL list type. The module itself has `hasTenant: false`.
- **No updatedAt or deletedAt**: omitted on purpose, since an immutable record is never updated.
- **Global switch `AUDITING_ENABLED`**: read once at boot by the bridges provider that binds `AuditingWriter`. Default `true` (absent or `'true'`: records are written); `'false'` binds a writer that inserts nothing and logs one warning at boot; any other value aborts the boot naming the variable. Audited repositories still open their transaction and pre-read when disabled. The retention purge is unaffected. There is no key-value switch on purpose: turning auditing off requires server access, not an application permission.
