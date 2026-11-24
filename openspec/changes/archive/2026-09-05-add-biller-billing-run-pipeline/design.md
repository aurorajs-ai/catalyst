## Context

See `proposal.md` — Why. This section records only the state of the codebase the approach has to fit,
each item verified in this repository rather than assumed.

**The queue infrastructure already exists and is single-connection.** `QueueManagerModule`
(`backend/src/@api/queue-manager/queue-manager.module.ts`) owns the one and only
`BullModule.forRootAsync` in the application. `@nestjs/bullmq` marks both `forRoot` and `forRootAsync`
`global: true` (`backend/node_modules/@nestjs/bullmq/dist/bull.module.js:70,90`), so **a bounded
context registers its own queues with `BullModule.registerQueueAsync` without importing
`QueueManagerModule`**. The proof by precedent is `backend/src/@config/bullmq/sap-queue.module.ts`,
which registers `SAP_SYNC_QUEUE` and is imported only by `SapIntegrationModule`
(`backend/src/@api/sap-integration/sap-integration.module.ts:65`).

**The inspectable-queue registry is a hardcoded array, not a contribution point.**
`backend/src/@app/queue-manager/queue-registry.providers.ts` declares
`QUEUE_NAMES_TOKEN` as `useValue: [SAP_SYNC_QUEUE]` and `QUEUE_RETENTION_TOKEN` as a record keyed by
queue name. Its own header records why: NestJS custom tokens have no `multi: true` equivalent, so
queues are declared once in that array rather than contributed cross-module. **Making the six new
queues appear in the queue-manager panel is therefore exactly one file edit** — that array plus that
record — and the file's co-located spec asserts the wiring, so the edit breaks the spec until the spec
is updated. That coupling is deliberate, per the same header.

**There is exactly one real worker in the repository.**
`backend/src/@app/sap-integration/application/workers/sap-sync-worker.ts` is an `@Injectable()`
`@Processor(QUEUE)` extending `WorkerHost`, with `process(job)` delegating to a public `dispatch()`
method so tests can call it without the decorator (the BullMQ plus ts-jest limitation its header
documents), and an `@OnWorkerEvent('failed')` hook that distinguishes a transient failure from
exhausted retries with `job.attemptsMade >= job.opts.attempts` and only then dead-letters. That shape
is the template for the six workers here.

**A real transaction exists and the handle travels through `repositoryOptions`.**
`DrizzleBaseRepository.getConnection()`
(`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:90-92`)
returns `repositoryOptions.transaction ?? this.db`, and every read and write path in that repository
resolves its connection through it. The consumer precedent is
`backend/src/@app/hub/app/application/create/hub-create-app.handler.ts`, which injects
`DRIZZLE_CONNECTION`, opens `db.transaction(async (t) => …)` and threads `t` as
`repositoryOptions.transaction` into every service and port call inside the callback.

**`get` applies no default limit.** `toRqbFindConfig`
(`…/drizzle-base.repository.ts:959-971`) sets `config.limit` only when the translation carries one, so
an unbounded `get` returns every matching row. The Query DSL validator caps an *explicit* `limit` at
`DEFAULT_MAX_LIMIT = 10000` and **rejects** above it rather than clamping
(`packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:48,129-130`). Any stage
that reads a population must therefore page deliberately; nothing will do it for us.

**`readonly: true` blocks clients but not the generated services.** The flag removes the property from
the DTOs and the GraphQL inputs and arms the runtime rejection in `sanitizeRecord`, and the generator
compensates by emitting an internal, wider payload type — the public input intersected with the
readonly properties as optional members — that the generated write **services** use
(`packages/cli/src/generator/domain/readonly-payload-types.ts`, whose header states this in full).
A counter or an invoice number can therefore be `readonly: true` and still be written by the backend's
own service in the same write as everything else.

**Atomic increment is a first-class repository operation.** `updateAndIncrement` compiles every numeric
payload field into `sql\`"column" + value\`` through `setDrizzleIncrementFunction`
(`packages/core-back/src/infrastructure/persistence/drizzle/functions/set-drizzle-increment.function.ts`),
so one `UPDATE … SET c = c + 1 WHERE …` statement does the work with no prior read. Declaring the
operation costs **no public write surface**: `packages/cli/src/generator/utils/path-allowed.ts:103-108`
lists only `@app/` paths for it, and only the service template exists on disk
(`packages/cli/src/templates/codegen/backend/@app/__module_name__/application/update/…-update-and-increment-….service.ts.eta`)
— no controller, no resolver, no handler.

**Auditing is wired to a no-op.** `backend/src/@aurora/shared.module.ts:34-35` binds `AuditingRunner`
to `AuditingRunnerDisabledImplementationService`, whose `create()` body is empty. `hasAuditing: true`
therefore buys the `@Auditing()` parameter decorator in the generated transports and the threading of
`repositoryOptions.auditing`, and writes nothing today.

**`avoidConstraint: true` is the convention in this bounded context.** Every relationship in the six
existing `blueprint/biller/*.aurora.yaml` files carries it, so no foreign key reaches Postgres and
referential integrity lives in the application layer — exactly as BR-BILLER-007 case 7 records for
`device.tariffId`.

**BR-BILLER-007 constrains the model.** A device has exactly one tariff and no assignment history, and
a tariff change is aligned to the device's anniversary with no proration. There is no tariff timeline
to reconstruct.

## Goals / Non-Goals

**Goals:**

- An execution model whose truth is in Postgres, so the run history, the per-customer retry and the
  deletion of a month never depend on Redis.
- A pipeline demonstrable end to end before any pricing rule exists.
- One narrow, database-free, queue-free seam for the calculation rules of change 3b to fill.
- No new architectural category: the seven aggregates are ordinary Catalyst aggregates, the queues follow
  the `SapQueueModule` precedent, the workers follow the `SapSyncWorker` shape, and the control-plane
  endpoints are `additionalApis`.

**Non-Goals:**

- Horizontal scaling or a second process. The PoC target of ~3.8 M transits a month is met by
  partitioned processing with several workers in one process, per §6 of the product definition; nothing
  here forecloses more workers later, and nothing here builds for them now.
- Real-time push. Progress is polled, per D14.
- A generic job-orchestration framework. Six queues, six workers, one chain.

## Decisions

### D1 — Each worker enqueues the next stage; no parent-child flows

**Chosen:** every worker, on success, enqueues the jobs of the next stage itself. The `cycle` worker
fans out one `customer` job per selected customer; each `customer` worker enqueues one `invoice` job;
the `invoice` worker enqueues one `pdf` job and, when the stage's pending count reaches zero, one
`remittance` job.

**Alternative considered:** BullMQ flows (`FlowProducer`) with a parent job depending on its children,
so the parent resolves only when the fan-out completes.

**Why the chosen one wins**, and it follows from the tables-as-truth decision rather than from taste:

1. **Per-customer retry weeks later.** Retrying one customer inside an existing run means enqueuing one
   `customer` job with the same run id, possibly long after the run finished. A flow's parent has
   already resolved; there is nothing to re-attach a child to. Re-creating the tree would create a
   second run id, which is precisely what the requirement forbids.
2. **The history outlives Redis.** Completed and failed jobs are evicted by retention (the SAP
   precedent keeps 1 000 completed for 7 days, 5 000 failed for 30). A flow's completion topology is
   Redis state and goes with them; the run, stage, error, invoice and remittance rows do not.
3. **Deleting a month is a SQL delete by run id**, not a Redis tree walk.
4. **One wiring style.** The repository's only worker registration path today is
   `registerQueueAsync` plus `@Processor`/`WorkerHost`. `FlowProducer` is a different provider that
   nothing here registers; adopting it would introduce a second style beside the only precedent.

**Cost accepted:** the chain's shape lives in code (each worker knows its successor) rather than in a
declared tree. Mitigated by keeping the successor a single call at the end of each `process()`, and by
the stage rows making the actual chain observable.

### D2 — One customer, one transaction; stage counters outside it

The `customer` worker opens `db.transaction(async (t) => …)` on the injected `DRIZZLE_CONNECTION` and
threads `t` as `repositoryOptions.transaction` into every service call inside — the
`hub-create-app.handler.ts` pattern, consumed by `getConnection()` at
`drizzle-base.repository.ts:90-92`. Inside that transaction: the invoice header, its lines, the
stamping of `billedAt` on the charges consumed. A throw rolls all of it back, so a half-composed
invoice cannot exist, and only that customer's job fails.

**Stage counters are updated outside that transaction**, after it commits (or, on failure, from the
worker's failed hook). Two reasons:

- **Correctness of meaning.** A counter is observability, not business consistency. If the invoice
  commits and the counter update then fails, the run is momentarily under-counted; if the counter were
  inside and the invoice rolled back, we would have neither. The former is recoverable by re-reading;
  the latter is a lost invoice.
- **Concurrency.** `UPDATE billing_run_stage SET jobs_completed = jobs_completed + 1 WHERE …` takes a
  row lock held until commit. Inside a per-customer transaction that lock is held for the whole
  composition of an invoice, so every worker of the run serialises on one row and the parallelism the
  design exists for disappears. Outside, the lock is held for the duration of one statement.

**Alternative considered:** one transaction for the whole run. Rejected outright: it makes a single
customer's failure roll back the month, contradicting the partial-failure requirement, and holds
locks for the length of the run.

### D3 — Counters are incremented atomically, never read-modify-written

**The race avoided is the lost update.** Two workers read `jobsCompleted = 5`, both compute 6, both
write 6. One completion vanishes; the stage's pending count never reaches zero; the run never closes
and the progress line hangs at 6/7 forever. This is not hypothetical — the customer stage is the one
place the design deliberately runs several jobs at once.

**Mechanism:** the generated `BillerUpdateAndIncrementBillingRunStagesService`, whose repository call
compiles to one statement through `setDrizzleIncrementFunction` (see Context). A completion is
`{ jobsCompleted: 1, jobsPending: -1 }` under `where: { billingRunId: { eq }, stage: { eq } }`; a
dead-letter is `{ jobsFailed: 1, jobsPending: -1 }`.

Therefore `billing-run` and `billing-run-stage` do **not** exclude `updateAndIncrement` from their
operations, unlike every other module of this bounded context. That costs no public write surface (see
Context) — the operation emits a service and a barrel entry, nothing a transport can reach.

The counter columns are `readonly: true`, so no client can set them and `sanitizeRecord` rejects a
payload naming one, while the increment service keeps writing them through the internal payload type.

**Alternative considered:** `SELECT … FOR UPDATE` then write. Rejected: it needs an extra round trip
and holds a lock across it, for a guarantee one `UPDATE` already gives.

**Alternative considered:** derive progress by counting rows (`COUNT(invoice) WHERE runId`). Rejected:
it cannot express "processed with no invoice" (CN-11) or "dead-lettered", and it makes the panel's
read a full scan.

### D4 — The calculator seam for change 3b

This is the most consequential shape in the change, because 3b's twelve rules land inside it.

**Placement.** `@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts`, an
`@Injectable()` whose `main(input)` is a **pure function of its argument**: no repository, no queue, no
clock, no configuration read. The `customer` worker gathers, calls it, and persists.

**Contract.** Types live beside it in
`@app/biller/billing-run/domain/biller-billing-calculation.types.ts` and are shipped by *this* change:

```ts
interface BillerBillingInput {
  period: string;                          // 'AAAAMM'
  periodStart: string;                     // 'YYYY-MM-DD'
  periodEnd: string;                       // 'YYYY-MM-DD'
  parameters: BillerBillingParameters;     // frozen on the run at launch (D12)
  customer: BillerBillingCustomerSnapshot; // id, code, taxId, status, deregisteredAt
  devices: BillerBillingDeviceSnapshot[];  // each with its tariff already resolved for periodEnd
  transits: BillerBillingTransitSnapshot[];// amounts exactly as delivered (BR-BILLER-003)
  services: BillerBillingServiceSnapshot[];
  charges: BillerBillingChargeSnapshot[];  // only those still pending
}

interface BillerInvoiceDraft {
  lines: BillerInvoiceLineDraft[];  // concept, deviceCount, quantity, netAmount, taxRate, sourceRef
  netTotal: string;
  taxTotal: string;
  grossTotal: string;
  toRefund: boolean;                // CN-12
}

// null means "nothing to bill" — CN-11, and the ONLY way to express it
main(input: BillerBillingInput): BillerInvoiceDraft | null;
```

Four properties make this a seam 3b can fill without touching the pipeline:

1. **Every input the twelve rules need is already there.** CN-1 and CN-2 need `deliveredAt`,
   `feeMode`, `deregisteredAt` and the tariff — all on the device snapshot. CN-3 is the tariff itself
   (BR-BILLER-006: the tariff *is* the promotion; its amount already includes the discount). CN-4 and
   CN-5 need `parameters.prorationBase` and the tariff window. CN-6 is `charges`. CN-10 is the
   separation of transits from the device's fee state. CN-11 is the `null` return. CN-12 is `toRefund`.
2. **No database, no queues, no injection.** The function receives data and returns data, so 3b's tests
   are table-driven fixtures with no `TestingModule`, no mocks and no fixtures database — which is what
   makes twelve numeric rules cheap to test exhaustively.
3. **Decimals travel as strings, never as JavaScript numbers.** Every monetary value in this bounded
   context is `decimal[12,2]` and every rate `decimal[5,4]`; routing them through IEEE-754 doubles is
   how rounding defects enter a billing engine. The snapshots carry the strings the repository returns
   and the draft returns strings; 3b decides internally how to compute with them.
4. **One tariff per device per run**, per BR-BILLER-007. The input deliberately carries no tariff
   timeline, because no assignment history exists to build one from. If 3b needs one, that is a schema
   change to `device`, not a widening of this type.

**In this change the body returns a zero draft**: an empty line list and `'0.00'` totals, with
`toRefund: false`. Every customer selected by the cycle is therefore invoiced, structurally complete
and arithmetically empty, which is exactly what makes the pipeline demonstrable now.

**Alternative considered:** a port token plus an adapter, so the calculator can be swapped by DI.
Rejected: nothing swaps it at runtime — 3b replaces the body in git — and a port with exactly one
adapter inside the same bounded context is indirection with no consumer. HR-PORTS-001 governs
cross-layer `@aurora ↔ @app` dependencies, not an intra-module seam.

**Alternative considered:** let the calculator read the repositories itself. Rejected: it destroys
every property above, and it puts twelve arithmetic rules behind a database fixture.

### D5 — The invoice number is generated in the handler from a sequence, not by a trigger

The number is the prefix, a zero-padded ten-digit sequence and the `MMAA` of the **billed period**.
Two routes were weighed seriously, because this repository already has a working precedent for the
other one.

**Route A — database trigger plus sequence** (the `production-order-header` precedent:
`backend/src/database/migrations/0003_create_production_order_header_code_sequence.sql` for the
sequence, plus a function and a trigger under `backend/src/database/procedures/`). The suffix problem
turns out to be solvable: the invoice row carries `period` and the insert sets it, so a `BEFORE INSERT`
trigger reads `NEW.period` and derives the suffix from it. The route is feasible.

**Route B — generate in the handler.** The `customer` handler calls
`nextval('biller_invoice_number_seq')` once, inside the transaction that writes the invoice and its
lines, and composes the string in TypeScript.

**Chosen: Route B.** Four reasons, in order of weight:

1. **The format is a runtime parameter.** `biller.billing.invoice.number.format` lives in the key-value
   store (D12) and can be edited without a redeploy. A value read from that store cannot reach a
   PL/pgSQL trigger without a second, parallel configuration path — a trigger that reads a
   configuration table is worse than the problem it solves.
2. **Fewer artefacts and no activation step.** Route A needs a sequence migration plus two procedure
   files, and the `tools` procedures lifecycle requires an operator to activate each and call
   `run-scripts` before the first insert. A forgotten activation is a `NOT NULL` insert failure during
   the demonstration. Route B needs one drizzle migration for the sequence and nothing else.
3. **The number is known inside the transaction.** The invoice, its lines and the remittance
   attribution are composed with the number in hand, rather than after a `RETURNING` round trip.
4. **The state stays in the right place.** The sequence holds state, so it belongs in a migration, not
   in a procedure — the lesson the `production-order-header` migration's own comment records. Route B
   keeps it there and drops the procedures entirely.

**Costs accepted and recorded:**

- `nextval` is non-transactional, so a customer whose transaction rolls back burns a number and leaves
  a gap in the series. Normal for invoice series, and monotonic uniqueness — the property that matters
  — is preserved under concurrency.
- Unlike a trigger, nothing at the database level stops a future backend caller inserting an invoice
  without going through the handler. Mitigated by the unique index on the number column: a duplicate is
  refused, and an absent one is refused by `NOT NULL`.

### D6 — Idempotency is a synthetic unique key, not a composite index

The invariant is one invoice per `(runId, customerId, period)`. The YAML grammar indexes one property
at a time, so a composite unique index has no schema expression.

**Chosen:** an `idempotencyKey` column, `varchar(128)`, `readonly: true`, `index: unique`, computed by
the handler as `runId:customerId:period` and written in the same insert. The generated index name
`biller_invoice_idempotency_key` is 30 characters, well inside the 63-character limit. A relaunch of
the same customer job violates the index; the handler catches that violation and returns without
failing the job — which is exactly the guarantee CA-9 asks for.

**Alternative considered:** add the composite index by hand to the generated `.schema.ts`. Rejected
for a concrete reason, not a stylistic one: the file is generated and locked per module, so it comes
back as an `.origin` proposal on every future regeneration of the module, and a reviewer who accepts
the codegen proposal silently drops the constraint that protects the invariant. A defect that
reappears on every regeneration and disappears silently is worse than one synthetic column.

**Alternative considered:** add the index only in the migration SQL. Rejected: `drizzle-kit generate`
diffs `.schema.ts` against the last snapshot, so an index that exists only in the migration is drift
the next `db:check` reports — the exact failure mode the migrations skill documents.

### D7 — The period registry distinguishes "taken" from "billed"

`billing-period` holds one row per period with a unique `period` and a reference to the vigent run.
**The row is created at launch**, inside the launch transaction, with `billedAt` null. It is stamped
when the run reaches `COMPLETED` or `COMPLETED_WITH_ERRORS`, and deleted when the run reaches `FAILED`
or `CANCELLED`.

That gives two distinct refusals with two distinct messages, which the specification requires
separately:

| Registry state | Second launch | Message |
| --- | --- | --- |
| No row | accepted | — |
| Row, `billedAt` null | refused, 409 | a run is already in progress for this period |
| Row, `billedAt` set | refused, 409 | the period is already billed; delete it first |

The unique index on `period` is also the concurrency control: two simultaneous launches both try to
insert, one wins, the loser's transaction aborts and reports the conflict. No application-level lock is
needed.

### D8 — Deletion is physical, and it has to be

The requirement says the month must end up "as if it had never been billed". Soft deletion cannot
deliver that here, for a mechanical reason rather than a philosophical one: **the unique index on the
invoice number is a database index and knows nothing about `deletedAt`**. A soft-deleted invoice still
occupies its number and its idempotency key, so the re-run is refused by the index. Physical deletion
is the only option that leaves the period billable.

The order matters because `avoidConstraint: true` means no `ON DELETE CASCADE` exists to do it for us.
In one transaction: invoice lines by run id, then invoices by run id, then the remittance by run id,
then `billedAt` cleared on the charges the run consumed, then the run set to `CANCELLED` with its
timestamp, then the `billing-period` row removed. A throw anywhere rolls the whole thing back, which is
what the "deletion is all or nothing" scenario asks for.

The run row itself is **kept** — it is the history entry the panel shows greyed out.

### D9 — `hasAuditing` per aggregate

The runner is a no-op today (`shared.module.ts:34-35`), so the flag buys a decorator and the threading
of a meta object. The decision is therefore about which aggregates would want the trail the day it is
switched on, not about cost.

| Aggregate | `hasAuditing` | Why |
| --- | --- | --- |
| `billing-run` | `true` | Who launched a billing cycle, and when, is the first question anyone asks about a month. |
| `billing-run-stage` | `false` | Counters are written dozens of times per run by workers, from a background context with no HTTP request and therefore no auditing meta to thread. An audit of a counter increment is noise even with the runner on. |
| `billing-run-error` | `false` | Written by the worker's failure hook; the row **is** the audit record. |
| `billing-period` | `true` | The "this month is billed" marker is exactly the state whose change history matters. |
| `invoice` | `true` | A fiscal document. |
| `invoice-line` | `false` | High-volume child of an audited parent, wiped wholesale by the deletion of a month — the `transit` / `service` precedent (design D6 of `add-biller-master-data`). |
| `remittance` | `true` | Low volume, operator-visible, one row per run. |

`hasTenant: false` and `hasOAuth: true` on all seven, matching the six existing modules.

### D10 — Reads, expressed in the Query DSL

- **Cycle stage, selecting the population.** Keyset, never `offset`:
  `{ where: { and: [{ status: { eq: 'ACTIVE' } }, { billingCycle: { eq: cycle } }, { rowId: { gt: lastSeen } }] }, order: [{ field: 'rowId', dir: 'asc' }], limit: 1000 }`, looping until a short page.
  The reason is in Context: `get` applies no default limit, so an unbounded read of the population is
  a full materialisation in one process — fine for 7 customers, fatal at the stated production target.
  The DSL caps an explicit `limit` at 10 000 and rejects above it, so 1 000 is comfortably inside.
- **Customer stage, gathering.** Four bounded reads, each keyed by the customer and windowed by the
  period: transits and services by `occurredAt` `{ between: [periodStartInstant, periodEndInstant] }`,
  charges by `chargedAt` `{ between: [periodStart, periodEnd] }` plus `billedAt: { isNull: true }`, and
  devices by `customerId` with `relations: { tariff: true }`.
- **Stepper.** The run by id with `relations: { stages: true }`, plus a paginated read of
  `billing-run-error` filtered by run id and `isResolved`. Note the orthogonality rule: `stages` inside
  `relations` shapes what loads; it never filters the run.
- **Run history for a month.** `billing-run` paginated, `where: { period: { eq } }`, ordered by
  `createdAt` descending, so cancelled runs and the vigent one come back together.

### D11 — Queue names, constants and registration

Six constants in `backend/src/@config/bullmq/billing-queue.constants.ts` and one
`BillingQueueModule` in `backend/src/@config/bullmq/billing-queue.module.ts` registering all six with
`registerQueueAsync`, imported by `BillerModule` — the `SapQueueModule` shape verbatim, including
per-queue `attempts`, exponential `backoff` and retention.

Names are kebab: `billing-sync`, `billing-cycle`, `billing-customer`, `billing-invoice`,
`billing-pdf`, `billing-remittance`. The product definition writes them with a colon; colons are legal
in queue names, but the repository's only precedent is a plain kebab string (`'sap-sync'`) and the
queue-manager panel routes by name, so kebab keeps both consistent. Recorded so nobody "fixes" it back.

Making them inspectable is one edit to `backend/src/@app/queue-manager/queue-registry.providers.ts`:
the six names appended to `QUEUE_NAMES_TOKEN`'s array and their retention policies added to
`QUEUE_RETENTION_TOKEN`. Its co-located spec must be updated in the same commit — the file's header
says that coupling is the point.

### D12 — Parameters are seeded into key-value and frozen onto the run

Five keys, namespaced:

| Key | Type | Meaning |
| --- | --- | --- |
| `biller.billing.vat.rate` | `NUMBER` | The VAT rate applied to the invoice base. |
| `biller.billing.vat.rounding` | `STRING` | `TOTAL` or `LINE`; the invoice's balancing rule. |
| `biller.billing.due.days` | `NUMBER` | Days added to the issue date to get the due date. |
| `biller.billing.invoice.number.format` | `STRING` | The number's composition pattern. |
| `biller.billing.proration.base` | `STRING` | `MONTHLY` or `DAILY`; the refund proration base. |

Seeded at boot through `TOOLS_KEY_VALUE_SEEDER` from a `keyValues` array in the bounded context's seed,
with `conflictTarget: ['id']` and `conflictUpdateFields: ['key', 'type', 'description']` — **never
`value`**, which is what makes a reboot safe after an operator has set real values. The real usage
cited: `backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts:39-42`.

Read at runtime through the `TOOLS_KEY_VALUE_CONFIG` port, **once per run, in the launch handler**, and
snapshotted onto `billing-run.parameters` (jsonb). Three consequences, all wanted:

- Every customer of a run computes under the same rules even if an operator edits a key mid-run.
- The run records which values produced its invoices — reproducibility, and an answer to "which VAT
  rate made this month".
- The job payloads stay exactly the four fields the message contract declares; the parameters ride on
  the run row, not on every message.

The jsonb is a **deliberate snapshot** — category 2 of the schema conventions, where drift from the
live configuration is the feature — and its field description says so.

`getKeyValue` returns `null` silently for a missing or inactive key. The launch handler therefore
validates the snapshot and **fails the launch loudly** with a message naming the missing key, rather
than defaulting: a silent default here is a wrong invoice.

### D13 — The control plane is three `additionalApis`, not a hand-written flow

Declared on `billing-run.aurora.yaml`:

| Path | Verb | Does |
| --- | --- | --- |
| `biller/billing-run/launch-billing-run` | mutation / POST | Validates the period, creates the run and its period-registry row in one transaction, enqueues the `sync` job. |
| `biller/billing-run/retry-billing-run-customer` | mutation / POST | Marks the error retried, adjusts the customer stage's counters, re-enqueues one `customer` job with the same run id. |
| `biller/billing-run/cancel-billing-run` | mutation / POST | The physical deletion of D8. |

The CLI scaffolds a controller, a resolver and a handler for each; the implementer fills the handler
body per the additional-apis workflow. This is why HR-FLOWS-001 is a COMPLY rather than a question:
these are aggregate operations the generator owns, not a hand-written protocol flow, so no
barrel-and-spread flow directory and no composite handler are involved.

Each is guarded by its own generated permission, assigned to a role by hand in the IAM panel as the
platform requires.

### D14 — Progress is polled, not pushed

The run and its stages are read through the standard generated read operations; the panel polls them.
The precedent is `frontend/src/app/domains/admin/apps/queue-manager/queue/data-access/use-queue-polling.ts`
— a 3-second interval that pauses while the tab is hidden and re-fetches on visibility change.

**Alternative considered:** a WebSocket channel. Rejected for this change: it is a new transport (an
architectural category), it needs its own authentication story, and it buys sub-second latency for a
progress bar whose steps take seconds. The read surface specified here is what a socket would push
anyway, so adopting one later changes the delivery and not the data.

### D15 — Stage semantics, including the two that do almost nothing

- **`SYNC`** — one job. In this proof of concept the simulated CRM face and the biller share one
  database, so there is no external system to reconcile. The stage performs the validation the state
  machine assigns to `VALIDATING`: the period is free and not already billed, the run's parameter
  snapshot is complete, every selected customer resolves and every device carries a tariff. It fails
  the run to `FAILED` when it cannot. Keeping the stage real rather than skipping it keeps the
  seven-step progress line honest and leaves the reconciliation a body to fill when a real CRM exists.
- **`CYCLE`** — one job. Selects the population by keyset (D10) and fans out one `customer` job each,
  setting the customer stage's `jobsTotal` before the first one runs so the progress line has a
  denominator from the start.
- **`CUSTOMER`** — one job per customer. Gathers, calls the calculator, persists in one transaction
  (D2), enqueues its `invoice` job. Throws `BillerSimulatedFailureError` when the customer's
  simulated-failure switch is on, so it dead-letters after its retries.
- **`INVOICE`** — one job per invoice. In this change it finalises the invoice's attribution and
  enqueues the `pdf` job; when the stage's pending count reaches zero it enqueues the single
  `remittance` job. The composition itself already happened in the customer stage, inside the
  transaction — splitting the write across two queues would put an invoice header and its lines in
  different transactions, which is exactly what D2 exists to prevent.
- **`PDF`** — one job per invoice, and in this change a deliberate no-op that closes its stage. It
  exists so the decoupling the acceptance criteria require is structurally real: the calculation
  completes without waiting for it. Rendering lands in a later change.
- **`REMITTANCE`** — one job. Collects the run's invoices with the refund flag clear, writes the
  remittance row as `GENERATED`, marks it partial when the run had dead-lettered jobs, and stamps the
  remittance reference onto each collected invoice. Writing the SEPA file is out of scope; the record
  it would be written from is not.

The progress line has **seven** steps, not six: the first is the run's own creation timestamp, the
other six are the stage rows.

### D15b — The billed month is anchored to UTC, and that is a decision, not an accident

A period `AAAAMM` runs from `AAAA-MM-01T00:00:00.000Z` to the last calendar day at
`23:59:59.999Z`. `billerDerivePeriodBounds` builds both bounds from string and table arithmetic, so
they never depend on the process timezone (F1), but choosing UTC as the anchor is a separate
decision that this section states so no reader has to infer it.

The consequence is real and is accepted: this business operates in Spain, where the accounting
month is counted in local time. A transit at `2026-09-01T00:30:00+02:00` — half past midnight on
1 September in Madrid — is `2026-08-31T22:30Z`, so it lands on August's invoice, and symmetrically
the last two hours of each local month land on the next one. Two hours of every month sit on the
adjacent invoice.

**Accepted for the proof of concept**, on the product owner's explicit decision. The behaviour is
deterministic and explainable, which is what a demonstration needs, and no transit data is seeded
by this change, so the exposure depends entirely on how the demonstration's data is loaded.

**The follow-up for real ingestion** is to derive the instants from a declared timezone rather than
hardcoding `Z`. That needs its own decision about where the zone comes from — fixed in the
key-value parameters beside the other billing parameters, or per tenant — and it must land before
any live transit feed does, because a period boundary cannot be corrected after the invoices for
both months have gone out.

### D16 — Naming and types

Aggregates: `billing-run` (`BillerBillingRun`), `billing-run-stage` (`BillerBillingRunStage`),
`billing-run-error` (`BillerBillingRunError`), `billing-period` (`BillerBillingPeriod`), `invoice`
(`BillerInvoice`), `invoice-line` (`BillerInvoiceLine`), `remittance` (`BillerRemittance`).

Enumerations are English even though the product definition writes them in Spanish, per the bounded
context's D9: states `CREATED | VALIDATING | IN_PROGRESS | COMPLETED | COMPLETED_WITH_ERRORS | FAILED |
CANCELLED`; stages `SYNC | CYCLE | CUSTOMER | INVOICE | PDF | REMITTANCE`; remittance status
`GENERATED | SENT` (see D18 for why `SENT` is modelled here even though nothing produces it yet).

Types follow the schema conventions and this repository's date rule: `period` is `char(6)`;
`periodStart`, `periodEnd`, `issuedAt` and `dueDate` are calendar dates (`date`); `createdAt`,
`startedAt`, `finishedAt`, `cancelledAt`, `recordedAt` and `retriedAt` are real instants (`dateTime`);
money is `decimal[12,2]`, rates `decimal[5,4]`; counters are `int`. Every relationship carries
`avoidConstraint: true` and every module the same seven `excludedOperations` as its siblings — except
`billing-run` and `billing-run-stage`, which keep `updateAndIncrement` per D3.

Descriptions are written as **one logical line** each. A folded block would be joined without spaces
and publish fused words into the GraphQL schema and the REST documentation, and no description names a
decision id, a rule id or this change — those never belong in a public API surface.

### D17 — Test strategy and runner

Runner: `pnpm --filter aurora-back test`. When a pattern is needed, jest is invoked from `backend/`
directly, because `pnpm` swallows flags after `--`; and the pattern must be a file name, never the
string `biller`, which matches this worktree's own path and would run the whole suite.

Test-first applies to every hand-written piece: the calculator seam's contract, the counter increments,
the launch and its refusals, the retry, the idempotency collision and the deletion. It does **not**
apply to CLI-generated files — those are tested at the template level, in Framework mode, never over
regenerable output.

Workers are tested by calling their extracted public method directly rather than through a
`TestingModule`, following `SapSyncWorker`'s documented reason: the `@Processor` decorator's BullMQ
import chain does not survive ts-jest. Each worker therefore exposes its logic as a public method that
`process(job)` delegates to.

Every generated write handler runs its decorators inside `TestingModule`, so any handler spec provides
an `EventEmitter2` and asserts against post-sanitize payloads.

### D18 — A "complementary remittance" is not a distinct row; it is just another remittance

The product definition (§5.4.3, rule 2) says a retried invoice joins the existing remittance while
it is not yet sent, and that a *complementary* remittance is produced once it has been sent. Read
on its own, "complementary" reads as a distinct kind of row — a second table, a flag, a subtype.

**The product owner settled the ambiguity directly: a complementary remittance is simply another
remittance for the same run.** No new column, no new table, no `isComplementary` flag. This
corrects two things this change originally shipped, both symptoms of taking "complementary"
literally instead of asking what it actually means:

1. **The unique index on `remittance.billingRunId` made the PRD's own rule impossible to express.**
   A `uniqueIndex` allows at most one remittance per run, so a second remittance — complementary or
   not — could never be inserted; the rule the same product definition describes could not be
   implemented, let alone tested. Corrected to a plain `index`: the constraint that "at most one
   remittance is open (`GENERATED`) at a time" is an application invariant enforced by
   `BillerBillingRunRemittanceSettlementService.settle` (D15, F7), not a database constraint —
   there is nothing wrong with several `remittance` rows sharing a `billingRunId` as long as at
   most one of them is open.
2. **`remittance.status` had exactly one value (`GENERATED`), so the branch the rule describes was
   dead code.** Nothing could move a remittance to a state where a retry could no longer join it,
   so "once it has been sent" had no representation and no test could exercise it. `SENT` is added
   to the enum now, even though **nothing in this change produces it** — writing the SEPA file is a
   later change, and that later change will be `SENT`'s first producer. Modelling the state now,
   ahead of its producer, is what makes the rule expressible and testable today rather than deferred
   alongside the SEPA-file change itself.

**The corrected rule, implemented in `BillerBillingRunRemittanceSettlementService.settle`:** a
retried invoice joins the run's `GENERATED` remittance if one exists; if every remittance of the
run is `SENT`, a new `GENERATED` remittance is created for that same run and the invoice joins it
instead. F7 extracted this out of the invoice worker precisely because the invoice worker is no
longer the only settlement path: the drain that triggers it now comes from three places (a real
invoice completed, a fresh customer with nothing to bill, a customer's first dead-letter). The run
carries however many remittances this produces — one per "the previous one got sent before I
retried" — and every one of them still references the same `billingRunId`.

**Alternative considered:** an `isComplementary: boolean` flag or a `COMPLEMENTARY` status value,
modelling the PRD's wording directly. Rejected on the product owner's own correction: it would
create a distinct-looking row for something that behaves exactly like an ordinary remittance in
every read, every report and every SEPA export — the only thing that actually varies is which run
and which status it carries, both of which the plain model already expresses.



- **A worker crashes between committing an invoice and incrementing the counter (D2).** → The run's
  counters under-report and the stage never closes on its own. Mitigated by the run being readable and
  the retry endpoint being able to reconcile; accepted because the alternative (counters inside the
  transaction) serialises the workers and can lose the invoice instead of the count.
- **`nextval` burns a number on a rolled-back customer (D5).** → Gaps in the series. Accepted and
  documented; monotonic uniqueness is the property that matters, and gaps are normal in invoice series.
- **The queue-registry edit breaks its own spec until updated (D11).** → Intentional coupling; the task
  list pairs the two edits so the break is never left standing.
- **The dev database is shared across worktrees and migrations apply at boot.** → Booting this branch
  applies its unmerged migration to the shared development database before review. A fact of the
  environment, not a defect; noted so nobody diagnoses it as one.
- **Six queues on one Redis connection, all workers in one process.** → At the PoC's volume this is
  correct and matches the scaling argument in the product definition. At production volume the
  customer stage would need several worker processes; nothing here forecloses that, and nothing here
  builds for it.
- **A regeneration of any biller module rewrites three bounded-context-scope files with no `.origin`
  and no warning** — the seed, the navigation and the icon aggregator. → With seven new modules
  generated in sequence this will happen repeatedly. The task list regenerates all thirteen modules
  and then reviews those three files against the history before committing, rather than trusting a
  clean-looking `git status`.
- **`avoidConstraint: true` means the database will not stop a dangling reference.** → An
  error row can outlive the customer it names. Accepted: it is the bounded context's existing
  convention and the error row is a historical record, where a dangling name is better than a cascade
  that erases the history.
- **Deferred: a run genuinely stuck `IN_PROGRESS` has no panel-reachable way out.** → `CANCELLABLE_STATES`
  (the cancel handler, D8) only accepts `COMPLETED` or `COMPLETED_WITH_ERRORS`. The group-10 integration
  pass found and fixed the specific defect that left a zero-customer run stuck `IN_PROGRESS` forever
  (see tasks.md 7.4/8.3), but the fix closes one cause, not the class: any future defect, a crashed
  worker process, or a Redis outage mid-pipeline can still leave a run `IN_PROGRESS` with no job left to
  drive it forward. Today an operator has no recourse from the queue-manager panel — the run cannot be
  cancelled (wrong state) and cannot be retried (retry targets one customer inside a
  `COMPLETED_WITH_ERRORS` run, not a whole stuck run). The period stays locked, and a fresh launch of it
  is refused as "already in progress" (D7) with no way to free it except a direct database write. The
  remedy is a fourth control-plane operation — an operator-only "force-fail" or "abandon" action that
  accepts `IN_PROGRESS`/`VALIDATING`, sets the run to `FAILED` with a recorded reason, and frees the
  period registry row — scoped narrowly enough that it cannot be reached for a run still being
  legitimately processed (e.g. gated by a minimum age, or by the queues actually being empty for that
  run). Not built here: it is a new control-plane surface (permission, handler, resolver) beyond this
  change's declared scope, and needs its own design pass on the safety gate that stops it from being
  used on a run that is merely slow rather than truly stuck.
- **Deferred: the composer's race-window catch can itself raise instead of returning the raced row.**
  → `BillerBillingInvoiceComposerService.compose`'s catch block calls `findExisting` again after a
  caught `idempotencyKey` unique-constraint conflict, on the SAME connection whose transaction
  Postgres has already aborted server-side after the failed insert — any further statement on that
  connection raises `current transaction is aborted, commands ignored until end of transaction
  block` instead of returning the raced invoice, so the retry-the-race path this code exists for can
  itself throw. The mechanism the real fix needs is a `SAVEPOINT` taken before the insert attempt,
  released on success and rolled back to (not the whole transaction) before the post-catch
  `findExisting` runs. Not built here: found during SPEC-CONFORMITY review, out of this change's
  six-fix scope.
- **Deferred: `customersTotal` is never populated, and `customersFailed` is not decremented on a
  successful retry.** → The cycle worker sets the customer stage's `jobsTotal` (design D15) but no
  code ever writes `billing-run.customersTotal`, so that run-level counter stays `0` for the life of
  every run. Symmetrically, `BillerCustomerWorker.onWorkerFailed` increments `customersFailed` on a
  dead-letter, but a subsequent successful retry (`resolvePriorErrorIfAny`) never decrements it back
  — so the run's own counters can drift from its stage's `jobsFailed`/`jobsCompleted`, which stay the
  authoritative source (spec: "Requirement: Stage counters are the panel's data source"). Not built
  here: found during SPEC-CONFORMITY review, out of this change's six-fix scope.
- **Deferred: `startStage` is not idempotent, so a retried sync or cycle job duplicates its stage
  rows.** → `BillerBillingRunStageProgressService.startStage` always inserts a fresh row
  (`id: uuid()`), and `billing-run-stage` carries no unique index on the `(billingRunId, stage)`
  pair — only `rowId` is unique. The sync worker creates `SYNC`, and the cycle worker creates
  `CYCLE`, `CUSTOMER`, `INVOICE`, `PDF` and `REMITTANCE`; a BullMQ retry of either worker re-runs
  those calls and leaves a second row per stage. The consequence is worse than a duplicated panel
  line: the abandoned row keeps a non-zero `jobsPending` that no worker will ever decrement, and
  `finalizeIfFullyClosed` asks whether EVERY stage of the run has drained, so the run can never
  reach a terminal state. The mechanism the real fix needs is a unique index on the pair plus an
  upsert (or a find-then-create) in `startStage`, so a retry re-uses the row it already created.
  Not built here: it is a schema change to a second aggregate on top of this change's fix scope,
  and the demo's own failure switch (BR-BILLER-005) exercises the customer stage, not these two.
- **Deferred: the window between a customer's commit and its counter update is not recoverable.**
  → `BillerCustomerWorker.dispatch` commits the invoice, its lines and the charge stamp in one
  transaction (design D5), then calls `completeJob` and the run-level increments OUTSIDE it,
  because those are atomic `SET c = c + n` statements on rows other workers touch concurrently. If
  the process dies between the commit and `completeJob`, the invoice exists but the stage counter
  never advances. The retry then finds the invoice already present through its `idempotencyKey`,
  so `composed.created` is false and the retry treats this customer as having nothing to bill: it
  resolves the reserved `INVOICE` slot without ever enqueuing the invoice job, and the committed
  invoice never gets its PDF. The mechanism the real fix needs is an outbox row written inside the
  same transaction and drained afterwards, so the counter update is derived from committed state
  rather than from the worker still being alive. Not built here: an outbox is a new architectural
  pattern for this bounded context, and the window needs a process death inside it, which the demo
  does not model.
- **Accepted coupling: cancelling a run clears `billedAt` by period window, not by the invoices it
  deleted.** → There is no FK from `charge` to the run or the invoice (the `avoidConstraint`
  convention), so the cancel handler clears every still-billed charge whose `chargedAt` falls in
  the run's period. This is sound only because the period registry admits at most one vigent run
  per period (D7), which makes "billed and inside this period" equivalent to "billed by this run".
  It is recorded rather than fixed because the equivalence is an invariant of another aggregate: if
  a later change ever allows two concurrent runs over one period, this query silently un-bills the
  other run's charges. The remedy at that point is to carry the charge ids on the invoice line, so
  the revert follows the invoices actually deleted.
- **Deferred: `settle` joins an invoice through a read-modify-write, outside any transaction.** →
  `BillerBillingRunRemittanceSettlementService.settle` writes the remittance reference onto the
  invoice and then updates the remittance's `invoiceCount`/`totalAmount` from the values it read a
  moment earlier. Two consequences. If the second write fails, the invoice carries the reference
  while the remittance never counted it, and the retry finds `closed === false` and skips
  settlement entirely — so the exact sum F8 bought is silently short by one invoice. And two
  concurrent joins can lose one another's update, the very race design D3 removed from the stage
  counters. The remedy D3 itself names is the generated `UpdateAndIncrement` service, one atomic
  `SET c = c + n` statement. It is not available here: `blueprint/biller/remittance.aurora.yaml`
  lists `updateAndIncrement` under `excludedOperations`, so reaching for it is a schema change plus
  a regeneration of the module, beyond this round's scope. The interim mechanism, if this is fixed
  before the schema changes, is to wrap the two writes in the `db.transaction` shape the rest of
  the module already uses.
- **Deferred: `TERMINAL_STATES` deliberately omits the two completed states, so a late settlement
  re-stamps timestamps.** → F4 guards `failRun` and finalization with `TERMINAL_STATES`, which
  holds `FAILED` and `CANCELLED` only. `COMPLETED` and `COMPLETED_WITH_ERRORS` are absent ON
  PURPOSE, because a successful retry must be able to move a run from `COMPLETED_WITH_ERRORS` back
  to `COMPLETED` (`closeRunIfNoUnresolvedErrors`). The cost is that a finalization arriving after a
  run already completed rewrites `finishedAt` and re-stamps the period's `billedAt`, moving
  timestamps the panel presents as that run's own history. The remedy is a narrower guard on the
  finalize path alone rather than a wider `TERMINAL_STATES`, which would break the retry path.
  Recorded rather than fixed because the observable damage is a moved timestamp, not a wrong
  invoice, and the narrower guard needs its own reasoning about which of the two paths may write.
- **Deferred: the generated invoice payload types force a JS-number round trip, against D3.** →
  D3 says decimals travel as strings, and F8 made the remittance obey it, but the values the
  remittance sums are written through `Number(...)`: the composer converts `netTotal`, `taxTotal`,
  `grossTotal` and each line's `quantity`, `netAmount`, `taxRate` and `grossAmount`. This is
  forced, not careless — `BillerCreateInvoicePayload` declares those fields as `number`
  (`@app/biller/invoice/application/biller-invoice.payload-types.ts:20`), and passing the strings
  straight through fails to compile with TS2322. Measured, because an earlier comment in that file
  blamed the GraphQL type, which is wrong: `GraphQLFloat` is an alias of `any`. Nothing is lost
  today, since every value in range round-trips through a double at scale 2 and lands in a
  `numeric(12,2)` column. It becomes a defect the moment the calculator seam returns more
  precision than the column scale, because the truncation then happens silently at the
  persistence boundary instead of at a named rounding step. The remedy is to widen those payload
  types in the generator (framework mode, `packages/cli`), which is out of this change's scope and
  is a prerequisite for change 3b rather than for this one.
- **Deferred: the period's upper bound is inclusive at millisecond precision, while the column
  keeps microseconds.** → `billerDerivePeriodBounds` returns `periodEndInstant` as
  `...T23:59:59.999Z` and every consumer windows with `between`. `timestamptz` stores
  microseconds, so a row at `23:59:59.9997` on the last day of the period falls outside — the same
  "lose the tail of the period" class F1 fixed, three orders of magnitude smaller. The correct
  shape is a half-open window, `[periodStart, nextPeriodStart)`, which needs no upper-bound
  arithmetic at all. Recorded rather than fixed because it changes the Query DSL operator in four
  places plus their tests, and because no data source in this proof of concept produces
  sub-millisecond timestamps: the seeder writes whole seconds and the transits arrive with
  millisecond precision at best. Fix it before any real ingestion lands.
- **Deferred: a failure AFTER a worker has spent its stage slot re-spends it on the retry.** →
  F5's second round moved every Redis and reservation call BEFORE the stage decrement in both the
  invoice and the customer worker, so the case measured during review — an enqueue that throws on
  every attempt eating one reserved slot per attempt — can no longer happen. A narrower window
  survives: a throw in `settle()` or in `finalizeIfFullyClosed`, both of which necessarily run
  AFTER the decrement, makes BullMQ retry the whole `process()` and spend a second slot. Closing
  it needs a decision this change should not make on its own — either a per-job settled marker
  (storage, so a schema change) or swallowing the post-decrement tail's failure into an error row
  instead of letting BullMQ retry it, which trades a retry for an operator-visible record. Both
  are defensible; the choice belongs with the product owner.
- **Not fixed, by explicit decision: the queue-manager panel exposes the six billing queues to
  direct enqueue.** → D11 registers `billing-sync`/`billing-cycle`/`billing-customer`/
  `billing-invoice`/`billing-pdf`/`billing-remittance` in `QUEUE_NAMES_TOKEN` so the panel can show
  them, per the security review's own finding: any holder of the queue-manager panel's author
  permission can use its generic "add job" action to enqueue directly into any of these six queues,
  bypassing every control-plane state guard (the launch handler's period-registry check, the retry
  handler's `COMPLETED_WITH_ERRORS` gate) — a hand-crafted `customer` job, for instance, runs the
  customer worker against a `runId` that was never validated or even created. This is a proof of
  concept and the attack needs a role separation (an operator holding queue-manager author
  permissions while lacking billing-run permissions, or vice versa misuse) the demo does not model,
  so it is NOT fixed here. The remedy, when this hardens beyond a PoC: make each of the six workers
  verify the run's current state and the targeted customer's population before doing any work (so a
  hand-crafted job finds nothing legitimate to act on), and stop the generic queue-manager panel from
  being able to write into queues that carry business authority in the first place.
