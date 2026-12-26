# Auditing

## Purpose

Audit trail of the data changes made through audited repositories, and a log of the outbound HTTP calls that integrations declare as monitored. A data-change write and its audit record commit or roll back together, so a record never exists without its change and a change never exists without its record. An HTTP communication record is written outside the real call and never blocks it.

## Modules

| Module | Responsibility |
|--------|----------------|
| data-change | Immutable audit log of data changes. One record per affected row: who (`actorKind`, `actorId`, `impersonatedBy`, `tenantIds`), what (`modelPath`, `modelName`, `auditableId`, `event`), when (`createdAt`), which request (`correlationId`) and the before/after values of the changed columns (`oldValue`, `newValue`). |
| http-communication | Immutable log of monitored outbound HTTP calls. One record per call: the integration (`system`, `captureLevel`), the call (`method`, `url`, `status`, `durationMs`, `error`), who made it (`actorKind`, `actorId`, `impersonatedBy`, `tenantIds`, `correlationId`), an optional `businessKey`, and at `PAYLOAD` level the masked headers and bodies with their sizes and truncated flags. `startedAt` is the instant the call began, `createdAt` the write time, `rowId` the write order. |

## Key Business Rules

- **Same transaction**: an audited write, its pre-read, its aggregate hook and its records run on one transaction. A failure of the record insert aborts the change.
- **Immutable records**: every write operation of `data-change` and `http-communication` is listed in `excludedOperations`, so neither has a create, update or delete route or mutation. There is no rollback of a record. The only removal is the scheduled retention purge.
- **Events**: `CREATED`, `BULK_CREATED`, `UPDATED`, `BULK_UPDATED`, `UPSERTED`, `DELETED` and `BULK_DELETED`. A bulk write produces one record per row; a link inserted or removed in an audited many-to-many pivot is recorded as `BULK_CREATED` or `BULK_DELETED` under the pivot aggregate name.
- **Delta**: an update records only the columns that changed, each whole (a jsonb or array column appears complete on both sides). An update whose delta is empty records nothing. `UPSERTED` has no pre-read, so its `oldValue` is null.
- **Exclusion and masking**: the YAML of the audited entity declares `auditing.excludedFields` (never recorded) and `auditing.maskedFields` (recorded as `[masked]`). Properties of type `secret`, `password` and `encrypted` are always masked; `createdAt`, `updatedAt` and `deletedAt` are always excluded.
- **Identity**: the actor, impersonator, tenants and correlation id come from the request context. A write outside a request context fails with `RequestContextNotOpenError`; a boot-time or scheduled writer of an audited entity opens a system context first.
- **Present need only**: a data-change record holds no request body, IP or user agent. An HTTP communication record holds only what the screens and the purge read.

## Main Flows

1. **Record a change**: audited repository write -> pre-read on the transaction -> write -> aggregate hook -> the agent builds the records (delta, exclusion, masking, identity) -> `AuditingWriter` inserts them on the same transaction.
2. **Read the history**: a reader with the `auditing.dataChange.get` permission lists the records and filters by entity (`modelName`, `auditableId`), ordered by `createdAt`; the composite index `(modelName, auditableId, createdAt)` serves that query.

## HTTP communication monitoring

The contract `AUDITING_HTTP_MONITOR` (`HttpMonitor`) lives in the scaffold (`@aurora/modules/http-monitor`) and is bound by this bounded context through the `auditing-http-monitor` bridges provider of the `tools` package. Scaffold code (mailbox readers) and package or project code (SAP, AI providers) consume the same token.

**Monitor a new integration**

1. Declare once, where the consumer knows its system: `{ system: 'kebab-case-name', level: 'METADATA' | 'PAYLOAD', maskedBodyFields?: string[] }` (`system` at most 63 characters).
2. Inject `AUDITING_HTTP_MONITOR`.
3. Create the client once per consumer instance, never per call: `monitor.createHttpService(declaration)` returns an axios-backed `HttpService`; `monitor.createFetch(declaration)` returns a `fetch`, which the Anthropic and OpenAI SDKs accept in their constructors.
4. Optionally wrap a unit of business work in `monitor.withBusinessKey(key, fn)` (1 to 255 characters). Every monitored call made inside `fn`, SDK internals included, carries the key; the nearest scope wins; a call outside any scope has no key.

A call that does not go through a monitored client is never recorded: there is no global interceptor and no URL table. Inbound requests and loopback calls do not belong here.

**What is stored**

- `METADATA` stores no headers and no bodies. `PAYLOAD` also stores the headers and both bodies.
- `authorization`, `proxy-authorization`, `cookie`, `set-cookie` and `x-api-key` are always stored as `[masked]`, in any case. Header names are lower-cased.
- `maskedBodyFields` replaces the value of each listed key with `[masked]` in JSON (at any depth) and form bodies. Matching is exact and case-sensitive. A credential passed through `auth` never appears.
- Bodies are cut to 65,536 bytes of UTF-8 after masking, on a character boundary; the size is the byte length before masking and `...BodyTruncated` tells the stored body is shorter. The URL is cut to 2046 characters.
- A text body above 8 MiB, and any body the masking cannot make safe, is not stored: the body is null, the size is kept and the truncated flag is true. The detail screen reads it as "not stored". A body is unsafe when the declaration lists fields and the body is text that is not JSON or form, JSON that does not parse or is too deeply nested, a form or JSON value whose decoded text still names a declared field, or text that cannot be percent-decoded.
- A binary body stores only its size. An event stream is captured until it ends, and the duration covers the whole stream.
- The name check is literal on decoded text. A deliberately obfuscated name inside an unstructured body, a name embedded in another key and a name inside an encoded string value are not detected.

**Identity and the no-context rule.** Actor, impersonator, tenants and correlation id are snapshotted from the request context when the call starts. A call made with no open context is not recorded and logs one warning naming the system (`not recorded: no request context open`). The fix belongs at the caller (`@WithSystemContext` or `RequestContext.runFromJob`), never in the monitor. `withBusinessKey` uses `AsyncLocalStorage` and so carries an implicit context across awaits: a callback that outlives its scope keeps the key it started with.

**Writing.** `record` is synchronous and never throws. Records go to a bounded in-memory buffer flushed every 2000 ms or at 100 records, in chunks of 100 rows, one in-flight flush at a time. The buffer drops records at 5000 entries or 32 MiB and logs one warning per interval with the count. A failed insert is logged and not thrown. Pending records are flushed on shutdown, but a SIGTERM that kills the process first loses what was buffered.

**Switch and retention**

- `AUDITING_HTTP_COMMUNICATION_ENABLED`: read once at boot by the bridges provider. Absent or `'true'` records; `'false'` binds an adapter that returns plain clients, runs `withBusinessKey` callbacks, still validates declarations, records nothing and logs one warning; any other value aborts the boot naming the variable. The retention purge and data-change auditing are independent of it.
- Retention: the key-value key `auditing.httpCommunication.retentionDays` (`NUMBER`, seeded `30`, an operator value survives a reboot). A daily purge (`04:30` UTC, its own advisory lock) deletes in batches by `createdAt`. A missing, inactive, non-integer or `< 1` value deletes nothing and logs a warning.

**Reading.** The permission `auditing.httpCommunication.get` (administrators only, no tenant scoping) guards every read. The list is ordered by `rowId` descending by default and can be searched by `businessKey` and filtered by `system`.

## Dependencies

- **Uses**: the request context of core-back (actor, tenants, correlation id); the key-value config port for the retention days.
- **Used by**: every bounded context with an entity declaring `auditing: { isActive: true }`, through the `AuditingWriter` port; every integration that declares a monitored client, through `AUDITING_HTTP_MONITOR` (SAP, the Google and Microsoft Graph mailboxes, the Anthropic and OpenAI-compatible assistants), both ports bound by this bounded context.

## Technical Notes

- **No self-auditing**: `data-change` declares no `auditing` block, so its own inserts are not audited.
- **JSONB values**: `oldValue` and `newValue` are jsonb keyed by property name.
- **System actors**: `actorId` is a varchar because a system actor's id is a declared name, not a UUID.
- **Tenants**: `tenantIds` is NOT NULL with an empty-array default; a NULL element inside `uuid[]` breaks the GraphQL list type. The module itself has `hasTenant: false`.
- **No updatedAt or deletedAt**: omitted on purpose, since an immutable record is never updated. `http-communication` also keeps `rowId` (the list framework orders by it) and has an index on `businessKey`, on `(system, startedAt)`, on `startedAt` and on `createdAt` (the purge).
- **Global switch `AUDITING_DATA_CHANGE_ENABLED`**: read once at boot by the bridges provider that binds `AuditingWriter`. Default `true` (absent or `'true'`: records are written); `'false'` binds a writer that inserts nothing and logs one warning at boot; any other value aborts the boot naming the variable. Audited repositories still open their transaction and pre-read when disabled. The retention purge is unaffected. There is no key-value switch on purpose: turning auditing off requires server access, not an application permission.
