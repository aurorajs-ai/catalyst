## Context

See proposal.md (Why). This section records only the measured state the approach depends on.

- **Event path (unchanged).** `SapEventMeshScheduler` (`@Interval`) → `SapEventMeshConsumer` →
  `SapIngestHandler` → BullMQ `sap-sync` → `SapSyncWorker` (`application/workers/sap-sync-worker.ts`)
  → `SapEventProjector`. It calls `SapClient.fetch` (single entity by key), never `fetchCollection`.
- **BC layout.** Hand-written flow code lives in `backend/src/@app/sap-integration/application/`
  split into `consumers/` (ingress drivers: Event Mesh scheduler + consumer + ingest handler),
  `services/` (`SyncStateService`, `SapSyncErrorService`, `EventLogService`, monitoring query) and
  `workers/` (BullMQ processors). Infrastructure (`SapClient`, connection adapters, port) lives in
  `infrastructure/`. Everything is registered by hand in the manually maintained region of
  `@api/sap-integration/sap-integration.module.ts`. The new pieces follow this layout; no new layer.
- **`SapClient.fetchCollection`** (`infrastructure/services/sap-client.ts:263`) builds
  `$format/$top/$skip/$expand` by string concatenation (`URLSearchParams` would encode `$`) and
  shares auth, 401-retry, 429 backoff and the concurrency semaphore with `fetch` (L241). Its only
  caller is the poller being deleted.
- **Queues.** `@config/bullmq/sap-queue.module.ts` registers `sap-sync` with env-driven
  `attempts`/`backoff` and retention constants from `sap-queue.constants.ts`. The Queue Manager
  lists exactly the names in the static array of `@app/queue-manager/queue-registry.providers.ts:44`
  (today two queues), plus a retention entry per queue. The repo has no `upsertJobScheduler` caller
  yet.
- **BullMQ 5.79.0** schedules a job scheduler's next iteration when the current job is FETCHED
  (`backend/node_modules/bullmq/dist/esm/classes/worker.js:540-544`), not when it completes.
- **Advisory-lock precedents.** `northwind-stock.scheduler.ts` takes a SESSION lock
  (`pg_try_advisory_lock`) on a dedicated client checked out from `DRIZZLE_CONNECTION.$client`,
  because the work is long and runs outside a transaction; `o-auth/.../token-retention.service.ts`
  takes `pg_try_advisory_xact_lock` inside one transaction. Both use a hard-coded single-bigint key
  (674519283, 982374871). No lock-id registry exists.
- **Generated CRUD emits events.** Every generated write handler carries
  `@EmitEvent('sapIntegration.<module>.<created|updated|upserted|deleted>')`
  (`packages/core-back/src/domain/decorators/emit-event.decorator.ts`); generated *services* emit
  nothing. `EventEmitterModule.forRoot()` (`@aurora/shared.module.ts`) uses default options: no
  wildcard, `.` delimiter.
- **Composite indexes** are declarable in YAML through `indexFields` (`blueprint/tools/procedure.aurora.yaml`);
  `type: jsonb` is available (`blueprint/tools/webhook.aurora.yaml`).
- **`SyncStateService.updateSyncState`** is a non-atomic find-then-write, increments by one per
  call, stamps Aurora wall-clock `lastSyncAt`, and logs-and-swallows any failure. It is observability,
  never a source of truth.

## Goals / Non-Goals

**Goals:**

- A generic extraction cycle driven only by a source row: no entity name, field name or service
  name in code.
- Exactly-once advance of the watermark per fully stored batch; at-least-once delivery of records
  to the consumer.
- Every cycle observable in the Queue Manager, in `SapSyncState` and, on failure, in `SapSyncError`.

**Non-Goals:**

- Any consumer of pull records, any cross-BC port, any change to the event path (proposal: Out of
  scope).
- Keyset pagination, OData V4 literals, single-field timestamps (`Edm.DateTimeOffset`), composite
  SAP keys: none is needed by a present source (see Risks).
- A seeded `BusinessPartner` source row: the operator creates it from the panel (values documented
  in `CONTEXT.md`).

## Decisions

### Owner decisions (final, recorded)

| #   | Decision | Why |
| --- | -------- | --- |
| D1  | One BC, two independent ingress paths; the pull path only adds pieces and reuses `SapConnectionPort`, `SapClient`, `SapSyncState`, `SapSyncError` and the panel. | ACME has no Event Mesh; duplicating connectivity or monitoring would fork them. |
| D2  | Module `sap-pull-source`: one row per business object, editable from the panel; the watermark lives in the same row. | AC1/AC2: extraction is configuration, not code; one row = one place to read and advance. |
| D3  | Module `sap-pull-record`: one row per extracted record with payload and status; the table is the queue; consumers mark, never delete; a retention purge removes old processed rows. | AC5: durability, retries and visibility come from Postgres, not from Redis. |
| D4  | Extraction runs as a BullMQ job scheduler per enabled source on a new queue registered in the Queue Manager. | Monitoring (run history) and in-cycle retry with backoff. Durability is not the reason. |
| D5  | A Postgres advisory lock per source prevents overlapping cycles. | BullMQ queues the next iteration on fetch; with ≥2 PM2 instances and a run longer than the interval, two cycles race the watermark. |
| D6  | An in-process `EventEmitter2` doorbell per business object at the end of every cycle, with no data. | The table already gives durability; EventEmitter2 fans out natively; a lost doorbell is repaired by the next cycle. |
| D7  | OData V2 delta filter on separate date and time fields, overlap window, stable `$orderby`. Paging amended by the owner on 2026-10-08: keyset (strictly after the last record seen), not `$top/$skip` — see D15. | Confirmed against standard `API_BUSINESS_PARTNER` A2X v1.7.0; one-second resolution; nullable change date. Offset paging loses records when a record already read changes mid-cycle. |
| D8  | The watermark advances only after every page of the cycle is stored. | AC2: a partial cycle must be re-read, never skipped. |
| D9  | Delete the temporary poller, its spec, wiring, `SAP_SYNC_POLL_*` vars and its `CONTEXT.md` section. | AC8. |
| D10 | Docs in present state: `CONTEXT.md` and `docs/sap-integration-flow.html`. | Docs describe the current system only. |

### D11 — Queue Manager registry: correct the spec, keep the static list (owner decision 2026-10-08)

`openspec/specs/queue-connection/spec.md` says the registry is "currently `[SAP_SYNC_QUEUE]`" and
that a `@Global` registry service MUST precede a second queue. The code already holds two queues in
the static array of `queue-registry.providers.ts` and works. This change adds a MODIFIED delta to
`queue-connection` that describes the present mechanism: one static list in
`QUEUE_REGISTRY_PROVIDERS`, one name entry plus one retention entry per queue. The pull queue is
added the same way. No `@Global` registry service is built.

- *Alternative rejected:* build the registry service now. No incident behind it; the static list
  has absorbed a second queue without defect (golden rule 3).

### D12 — Names and placement

| Piece | Name | Location |
| ----- | ---- | -------- |
| Source aggregate | `sap-pull-source` / `SapIntegrationSapPullSource` | `blueprint/sap-integration/sap-pull-source.aurora.yaml` → generated |
| Record aggregate | `sap-pull-record` / `SapIntegrationSapPullRecord` | `blueprint/sap-integration/sap-pull-record.aurora.yaml` → generated |
| Queue | `SAP_PULL_QUEUE = 'sap-pull'` + `SAP_PULL_COMPLETED_RETENTION` / `SAP_PULL_FAILED_RETENTION` | `@config/bullmq/sap-queue.constants.ts`; registered by a second `registerQueueAsync` inside the existing `SapQueueModule` |
| Job scheduler id / job name | `sap-pull:<sourceId>` / `sap-pull-extract`, data `{ sourceId }` | — |
| Scheduler reconciler | `SapPullScheduler` | `application/consumers/sap-pull.scheduler.ts` (ingress driver, beside `SapEventMeshScheduler`) |
| Worker | `SapPullWorker` (`@Processor(SAP_PULL_QUEUE)`) — lock + delegate + failure hook | `application/workers/sap-pull-worker.ts` |
| Cycle | `SapPullExtractorService` | `application/services/sap-pull-extractor.service.ts` |
| Pure delta helpers | `buildDeltaFilter`, `deltaOrderBy`, `subtractOverlap` | `application/services/sap-pull-delta.ts` |
| Lock key | `sapPullLockKey(sourceId)` | `application/workers/sap-pull-lock.ts` |
| Doorbell event | `sapIntegration.sapPullRecord.pending.<businessObjectCode>` (e.g. `…pending.BusinessPartner`), built by `sapPullPendingEvent(code)` | `application/services/sap-pull-delta.ts` |

All new providers are spread into the manually maintained region of
`@api/sap-integration/sap-integration.module.ts` through the existing barrels (**HR-MODULES-001**,
**HR-FLOWS-001**: no `<flow>.module.ts`, no transport — the flow has no controller or resolver;
**HR-BARRELS-004**: imports through module barrels). The source and record modules are declared in
YAML and generated, edited in place with `.origin` reconciliation (**HR-CODEGEN-001**).

### D13 — `sap-pull-source` fields

`hasOAuth: true`, `hasTenant: false`, `hasAuditing: true` (operator-edited configuration, same as
the sibling modules). Mandatory `id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`.

| Field | Type | Notes |
| ----- | ---- | ----- |
| `businessObjectCode` | varchar(64), not null, `index: unique` | Key consumers listen on (`BusinessPartner`). One source per business object. |
| `service` | varchar(128), not null | OData service path segment (`API_BUSINESS_PARTNER`). |
| `entitySet` | varchar(128), not null | `A_BusinessPartner`. |
| `keyField` | varchar(128), not null | Record key property; last `$orderby` tiebreaker and `sapKey` of each row. |
| `expand` | varchar(1024), nullable | OData comma syntax, split on `,`. |
| `select` | varchar(2048), nullable | OData comma syntax. When set, the request selects it ∪ `keyField` ∪ the four date/time fields — they are declared in the same row and the cycle cannot compute the watermark without them. |
| `creationDateField`, `creationTimeField`, `changeDateField`, `changeTimeField` | varchar(64), not null | `CreationDate`, `CreationTime`, `LastChangeDate`, `LastChangeTime`. |
| `pageSize` | int, not null, default 500 | `$top`. |
| `intervalMinutes` | int, not null, default 15 | Job scheduler `every`. |
| `overlapSeconds` | int, not null, default 600 | Subtracted from the watermark. |
| `maxAttempts` | int, not null, default 5 | Retry limit for `FAILED` records; read by the consumer's adapter (T-157). |
| `retentionDays` | int, not null, default 30 | Purge age of `PROCESSED` records. |
| `isActive` | boolean, not null, default false | Only active sources get a job scheduler. |
| `watermarkDate` | date, nullable | Pass A watermark: SAP-side date of the newest change stored by pass A. |
| `watermarkTime` | varchar(8), nullable | SAP-side time `HH:MM:SS` paired with `watermarkDate`. |
| `creationWatermarkDate` | date, nullable | Pass B watermark: SAP-side date of the newest creation stored by pass B. |
| `creationWatermarkTime` | varchar(8), nullable | SAP-side time `HH:MM:SS` paired with `creationWatermarkDate`. |

Why `date` + `varchar(8)` and not `dateTime`: the value is SAP's own wall-clock in SAP's own frame
(the filter compares SAP against SAP). A `dateTime` column is `timestamptz` and would be read as an
Aurora instant; the YAML has no `time` type. Each pair is the watermark of ONE pass: both null =
that pass never ran → its first page carries no lower bound (full load of that pass). The watermarks
stay editable from the panel: rewinding one is the operator's only way to force a re-extraction of
its pass.

All tuning lives on the row rather than in env vars: it is per business object and the panel is
where the operator already edits the source (AC1).

### D14 — `sap-pull-record` fields: one row per extraction, append-only

`hasOAuth: true`, `hasTenant: false`, `hasAuditing: false` (machine-written, page-sized batches;
auditing would add one audit row per record). Mandatory `id`, `rowId`, `createdAt`, `updatedAt`,
`deletedAt`.

| Field | Type | Notes |
| ----- | ---- | ----- |
| `businessObjectCode` | varchar(64), not null, `index: index`, `indexFields: [businessObjectCode, status]` | Scalar, no relation to the source: the consumer knows the code, and deleting a source must not cascade over unprocessed rows. |
| `sapKey` | varchar(255), not null | Value of the source's `keyField`. |
| `payload` | jsonb, not null | Raw OData record, no mapping (**HR-ACL-001**: no SAP type, no cast). |
| `status` | enum `PENDING \| PROCESSED \| FAILED`, not null, default `PENDING` | Single discriminator of the outcome. |
| `attempts` | int, not null, default 0 | Incremented by the consumer on each failure; retryable = `FAILED` and `attempts < source.maxAttempts`. |
| `errorMessage` | text, nullable | Last consumer failure. |
| `processedAt` | dateTime, nullable | Set by the consumer when marking `PROCESSED`; the purge measures retention from it. |

`excludedOperations` mirrors the siblings (`count`, `getRaw`, `max`, `min`, `sum`,
`updateAndIncrement`); `createBatch`, update and delete stay: the extractor and the consumer use their services (the
retention purge runs a plain Drizzle DELETE instead, see D16).

- *Alternative rejected: upsert per (`businessObjectCode`, `sapKey`).* A re-extraction would
  overwrite a row the consumer may be processing, so a consumer could mark `PROCESSED` a payload it
  never saw. Append-only rows are immutable once written except for their status; duplicates from
  the overlap are absorbed by the idempotent consumer, which processes `rowId` ascending so the
  newest extraction of a key lands last.

### D15 — Delta query (OData V2): two keyset passes per cycle

D7's paging was amended by the owner on 2026-10-08: offset paging (`$skip`) loses records when a
record already read changes mid-cycle (it moves to the end of the order, every later record shifts
one position left and the first record of the next page is never read). Paging is now keyset:
every page filters strictly after the last record seen, with `$top` and a stable `$orderby`, and
no `$skip`. The rest of D7 (separate date/time fields, overlap, nullable change date) stands.

Effective timestamp of a record = change date + change time, or creation date + creation time when
the change date is null. OData V2 cannot `$orderby` a coalesced expression, and the position of
nulls in `$orderby` is server-defined, so one ordered stream cannot carry both cases. Each cycle
therefore runs **two passes**, each with its own total order and its own keyset:

| Pass | Records | `$orderby` | Keyset fields |
| ---- | ------- | ---------- | ------------- |
| A | change date not null | `<changeDate>,<changeTime>,<keyField>` | change date, change time, key |
| B | change date null | `<creationDate>,<creationTime>,<keyField>` | creation date, creation time, key |

Both orders are total because the key is the entity key (unique, never null); `$orderby` and the
`gt` comparisons are evaluated by the same server, so the order a page is sorted in is the order the
next page's filter continues from. The scheme uses only what D7's filter already uses (`gt`, `eq`,
`and`, `or`, `eq null`) plus `ne null` and `gt` on the string key — both to be confirmed on ACME.

Pure functions in `sap-pull-delta.ts`:

1. **Parse.** `Edm.DateTime` `/Date(<ms>)/` → `YYYY-MM-DD` read in UTC (SAP sends day-only dates
   as UTC midnight); `Edm.Time` `PTxxHxxMxxS` → `HH:MM:SS`. A record whose pass date is set but
   whose paired time is null breaks the keyset (`gt` on null is never true), so the cycle fails
   naming the field and the key (stage `PROJECT`) instead of guessing a time.
2. **Cutoff.** Per pass, `subtractOverlap(<pass watermark date>, <pass watermark time>,
   overlapSeconds)` (pass A: `watermarkDate`/`watermarkTime`; pass B: `creationWatermarkDate`/
   `creationWatermarkTime`) combines the pair
   into a naive date-time computed in UTC arithmetic (no local time zone), subtracts the overlap
   and splits it back — crossing midnight is handled by the arithmetic, not by string edits. The
   overlap applies only to the lower bound of each pass's FIRST page.
3. **Filters** (`D`/`T` = cutoff as `datetime'YYYY-MM-DDT00:00:00'` / `time'PT15H41M04S'`;
   `d`/`t`/`'k'` = date, time and key of the last record of the previous page; `Cd`/`Ct` = change
   date/time fields, `Rd`/`Rt` = creation date/time fields, `K` = key field, all from the row):

   ```
   Pass A, first page:  Cd ne null and (Cd gt D or (Cd eq D and Ct gt T))
   Pass A, next pages:  Cd ne null and (Cd gt d or (Cd eq d and (Ct gt t or (Ct eq t and K gt 'k'))))
   Pass B, first page:  Cd eq null and (Rd gt D or (Rd eq D and Rt gt T))
   Pass B, next pages:  Cd eq null and (Rd gt d or (Rd eq d and (Rt gt t or (Rt eq t and K gt 'k'))))
   ```

   A pass with no watermark (first cycle) → its first page is only `Cd ne null` / `Cd eq null`.
   The key literal escapes `'` as `''`, as the existing key-predicate builder does.
4. **Paging.** `$top=pageSize`; a pass ends when a page returns fewer than `pageSize` records.
   Pass A runs before pass B; both must finish before any watermark moves (D8).
5. **Watermarks.** Each pass is ascending, so its last record holds its maximum. Each pass has
   its OWN watermark, advanced only from its own last record: pass A from the last change
   timestamp, pass B from the last creation timestamp. They are written together after the whole
   batch. A pass that read no record leaves its own watermark unchanged. A single shared watermark
   (the max of both) would be wrong: pass B can run long after pass A ended, and a record changed
   in between would fall below the shared watermark and never be read by pass A.

Why this is safe under mid-cycle changes: the filter continues by value, not by position, so a
record not yet read is never skipped. A record read and then changed reappears later in pass A (a
duplicate the idempotent consumer absorbs). A record that leaves pass B because it gets its first
change mid-cycle carries a change time at or after the cycle, so the next cycle's pass A reads it
(the overlap covers commit latency).

- *Alternative rejected: one pass on `Cd`, `Ct`, key with nulls included.* The null group has no
  usable keyset (its records are ordered only by key, not by creation time) and the server decides
  where nulls sort.

`SapCollectionSpec` gains `filter?: string`, `orderBy?: string[]`, `select?: string[]`; the URL
builder appends them by concatenation, encoding each value with `encodeURIComponent` exactly as it
already does for `$expand` (additive; the event path's `fetch` is untouched).

### D16 — The cycle

`SapPullWorker.process(job)`:

1. Check out a dedicated client from `DRIZZLE_CONNECTION.$client` and
   `SELECT pg_try_advisory_lock($1, $2)` with the D17 key. Not acquired → log at debug and complete
   the job (the holder rings the doorbell). Same release discipline as `northwind-stock.scheduler.ts`:
   unlock in all paths, destroy the client if the unlock itself fails.
2. Delegate to `SapPullExtractorService.extract(sourceId)`:
   - read the source row by id; missing or `isActive = false` → warn and return (a job queued
     before the reconcile removed its scheduler);
   - exactly one of `watermarkDate`/`watermarkTime` set, or exactly one of `creationWatermarkDate`/
     `creationWatermarkTime` set → throw `PROJECT` before any SAP request: a half watermark is an
     inconsistent row, and a silent full load would hide it (both empty of a pair stays a full
     load of that pass);
   - fetch pages (D15); after each page store its records through the generated
     `createBatch` **service** (status `PENDING`), so memory is bounded by one page;
   - after the last page, write the watermark pair of each pass that read a record through the
     generated update-by-id **service**, in one write (D8);
   - `SyncStateService.updateSyncState(connectionId, businessObjectCode, true)`;
   - delete `PROCESSED` records of this business object with `processedAt` older than
     `retentionDays`, with a plain Drizzle `DELETE` on `DRIZZLE_CONNECTION` (hard delete, no
     `RETURNING`). Neither the generated delete service nor the record repository is used: both
     load every matching row into memory before deleting.
3. Emit the doorbell `sapPullPendingEvent(businessObjectCode)` with no payload once the lock was
   held — after success and after a failure alike (rows stored before a failure are valid records;
   the doorbell carries no claim of success). Then release the lock. The job carries only
   `sourceId`, so the worker re-reads the source row for its `businessObjectCode`; a source deleted
   mid-cycle rings no doorbell, and its final failure is only logged (no SyncState, no SapSyncError).

Internal writes use generated services, not handlers, deliberately: handlers emit
`sapIntegration.sapPullSource.updated`, which `SapPullScheduler` listens to (D18) — a watermark
write through the handler would re-reconcile every scheduler on every cycle. Services write only the
fields given (the `SyncStateService` precedent), so no diff is computed and **HR-PERSISTENCE-001**
is not engaged; any hand-written update handler added later keeps `Obj.diffAtomic`.

A failure anywhere throws; nothing is swallowed. Rows already stored stay `PENDING`, the watermark
does not move, BullMQ retries with backoff, and the retry re-reads from the persisted watermark
(duplicates absorbed by the consumer). The extractor tags each thrown error with its stage —
`FETCH` (SAP read) or `PROJECT` (storing rows or writing the watermark in Aurora). On exhaustion,
`@OnWorkerEvent('failed')` (in-process, so the tagged error instance arrives intact) calls
`updateSyncState(connectionId, code, false)` and `SapSyncErrorService.record({ source: POLLING,
stage, entityType: businessObjectCode, entityKey: null, ... })`. Record-level failures belong to
the record row (`FAILED`, `attempts`, `errorMessage`) and are written by the consumer.

Queue default job options (in `SapQueueModule`, env-driven like `sap-sync`):
`SAP_PULL_MAX_ATTEMPTS` (default 3), `SAP_PULL_BACKOFF_MS` (default 60000, exponential); retention
constants equal to `sap-sync`'s (`{count:1000, age:604800}` / `{count:5000, age:2592000}`).
`connectionId` is read from `SAP_CONNECTION_ID` once per cycle, as the event path does.

### D17 — Advisory lock key per source

Two-key form `pg_try_advisory_lock(int4, int4)`:

- key 1 = a fixed namespace literal for the pull path, declared once in `sap-pull-lock.ts`;
- key 2 = the first 4 bytes of `sha256(sourceId)` read as a signed int32 (Node `crypto`, testable
  without Postgres; not `hashtext`, which is an undocumented internal).

Collision reasoning: Postgres keeps the single-bigint and the two-int4 key spaces separate, so no
pull lock can collide with `northwind` or token-retention, whatever their literals. Within the pull
namespace, two sources collide with probability ≈ n²/2³³ (≈1.5·10⁻⁷ for 50 sources); the effect is
that two sources serialize and one skips a tick — visible as lag, never a corrupt watermark. The
key derives from the source id, so renaming a business object code does not move its lock.

- *Alternative rejected:* a central lock-id registry, which the existing comments anticipate. A
  derived key needs no registry entry per source, and the namespace literal is one constant.

### D18 — Job scheduler lifecycle

`SapPullScheduler.reconcile()` lists active sources, `upsertJobScheduler('sap-pull:<id>',
{ every: intervalMinutes·60000 }, { name: 'sap-pull-extract', data: { sourceId } })` for each, then
`getJobSchedulers()` and `removeJobScheduler()` for every `sap-pull:*` id not in the active set. It
runs:

- at `onApplicationBootstrap` (every instance; the operation is idempotent);
- on `sapIntegration.sapPullSource.created|updated|upserted|deleted` (`@OnEvent`), emitted by the
  generated handlers the panel calls. Reconciling the whole set instead of reading the event payload
  covers bulk updates and deletes with one code path.

A source whose `intervalMinutes` is not a positive integer is skipped with a `logger.error` naming
the source and the value (BullMQ throws on `every: 0`, which would fail the reconcile and the
boot); the others are still reconciled, and its stale scheduler is removed like any inactive
source's.

The event fires in the instance that served the request, but the scheduler lives in Redis, so the
change is global. Cost: one listener method over events the generator already emits; no new
machinery. Without it, an interval change or a disable from the panel would wait for the next boot.

### D19 — Monitoring writes on the pull path

The pull path calls `SyncStateService.updateSyncState` and `SapSyncErrorService.record` as they
are (D1). On this path `processedCount` counts successful cycles, not records, and `entityType` is
the `businessObjectCode`. `updateSyncState` is non-atomic, log-and-swallow and stamps Aurora
wall-clock time: it is fit for a dashboard, and that is exactly why it can never hold the watermark,
which must be durable, exact and in SAP's frame. The event path's calls do not change.

### D20 — No cross-BC surface in T-156

T-156 publishes no port and no `@bridges` file (**HR-BRIDGES-002**, **HR-BARRELS-002**). Pointer
for T-157: its consumer BC owns the read-and-mark port (pending and retryable rows by
`businessObjectCode`, `rowId` ascending; mark `PROCESSED`/`FAILED`), the adapter lives in
`@bridges/sap-integration/` over the generated services, and the doorbell name builder moves there
when T-157 needs it (`catalyst-cross-bounded-context-ports`).

### D21 — Poller removal and docs

Delete `business-partner-polling.sync.ts` and its spec, its export in `consumers/index.ts`, its
provider and header line in `sap-integration.module.ts` (`ScheduleModule` stays: the Event Mesh
scheduler uses `@Interval`), the `SAP_SYNC_POLL_*` variables and the `CONTEXT.md` section.
`CONTEXT.md` gains the two modules, the pull path, the per-source fields with a worked
`A_BusinessPartner` example, and the queue. The flow HTML replaces the poller box with the pull
path and corrects "Projector … No hace I/O". The `source` and `eventId` descriptions in
`sap-sync-error.aurora.yaml` stop naming `BusinessPartnerPollingSync`. BR-SAP-EVENT-LOG-001 is
untouched: the pull path never writes `SapEventLog`.

### D22 — Test strategy

TDD, runner `pnpm --filter aurora-back test <file>` (Vitest), one spec beside each subject:

- `sap-pull-delta.spec.ts` — date/time parsing, overlap across midnight, the four filter shapes
  (first/next page × pass A/B) with and without watermark, key quote escaping, non-string key
  rejection, null-time rejection.
- `sap-client.spec.ts` — collection URL with `$filter`/`$orderby`/`$select`, no `$skip` when not
  given, `$` never encoded.
- `sap-pull-extractor.service.spec.ts` — each pass stops on a short page and the next page's filter
  continues from the last record; pass B runs after pass A; rows stored per page;
  each pass starts at its own watermark and the write carries each pass's own last position, only
  after the last page; a failure on page N leaves the watermarks untouched; purge predicate through
  a plain `DELETE` with no `RETURNING`; inactive source returns.
- `sap-pull-worker.spec.ts` — lock not acquired skips; unlock on success and failure; doorbell
  emitted once per held lock; exhaustion writes `SyncState` false and a `POLLING` error with the
  tagged stage (mocked client, like `northwind-stock.scheduler.spec.ts`).
- `sap-pull.scheduler.spec.ts` — upserts active, removes stale `sap-pull:*`, ignores foreign ids.
- `sap-pull-lock.spec.ts` — deterministic, int32 range.

Each test must fail if the logic it names is broken. Generated files are not TDD'd. AC9 is a manual
run against ACME with evidence in the task.

## Risks / Trade-offs

- [Single consumer per business object] One status column per row; the doorbell is consumed by
  whoever processes the rows. → N consumers would need append-only rows with a per-consumer
  cursor (`rowId`) and a purge below the lowest cursor. YAGNI now.
- [Physical deletes] Polling by date never sees them. → SAP masters are blocked or archived, which
  arrives as a change.
- [Child entities] Only `A_BusinessPartner` has change date/time; `A_Supplier` has only
  `CreationDate`; `A_SupplierCompany` and `A_BusinessPartnerAddress` have none. A child change is
  seen only if SAP touches the header change date. → Verify against ACME (T-157 AC3).
- [Redis restarts empty while the app runs] Job schedulers vanish until the next boot. → Visible
  as growing lag in `SapSyncState`; no data loss (watermark and rows are in Postgres).
- [SAP local time and daylight saving] If ACME stamps change times in a local zone with DST, the
  autumn hour repeats and changes in the second pass carry earlier times than the watermark. →
  An overlap ≥ 3600 s covers it; verify the time zone in the ACME check (Open Questions).
- [String keys only] The keyset filter quotes the key (`K gt 'k'`), so it is valid only for an
  `Edm.String` key. A record whose key is not a non-empty string (a number included) fails the cycle
  as `PROJECT`, naming the key field. A numeric-key entity needs an unquoted literal first.
- [Keyset assumptions] The order is total only because the key is unique, and paging continues
  correctly only if a pass date always comes with its time. → The first holds by definition of the
  entity key; a violation of the second fails the cycle visibly (D15 step 1). Both, plus `ne null`
  and string `gt` support, are checked in AC9.
- [Overlap duplicates] Every record changed in the last `overlapSeconds` is stored again each
  cycle. → Cost bounded by overlap/interval; idempotent consumer; purge by retention.
- [Long initial load] One dedicated pool connection per running source holds the session lock for
  the whole load; worker concurrency 1 per instance serializes sources on that instance. →
  Acceptable for the present single source; other instances pick other sources.

## Migration Plan

1. Declare both YAMLs, `catalyst generate` (backend and frontend), reconcile `.origin`.
2. `pnpm db:generate` for the two tables; the migration applies at boot.
3. Deploy: no source rows → no schedulers, the path is inert.
4. Operator assigns the generated permissions to roles (manual) and creates the `BusinessPartner`
   source from the panel with `isActive = true` → reconcile creates its scheduler; the first cycle
   is a full load.
5. Rollback: set `isActive = false` on every source (schedulers removed), then revert the deploy.
   The tables can stay; the removed poller was off by default and is not restored.

## Open Questions

- **ACME `$metadata` and live access (AC4, AC9).** Confirm on ACME's own S/4: field names,
  `Edm.DateTime`/`Edm.Time` types and nullability of the four fields, whether a never-modified
  record has a null or a populated `LastChangeDate`, whether a non-null change date can come with a
  null time, the time zone of change times (DST), `ne null` and string-key `gt` support, and header change-date movement on
  child changes. The verification task stays pending until access exists.
- **Defaults — confirmed by the owner (2026-10-08), no longer open:** `overlapSeconds` 600 (kept
  below 3600 s on purpose; raise it per source if the ACME check shows DST-local change times), `maxAttempts` 5, `retentionDays`
  30, `pageSize` 500, `intervalMinutes` 15, queue `SAP_PULL_MAX_ATTEMPTS` 3 with
  `SAP_PULL_BACKOFF_MS` 60000.
