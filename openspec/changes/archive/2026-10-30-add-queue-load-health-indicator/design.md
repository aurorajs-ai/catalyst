## Context

See `proposal.md` (Why) and the three delta specs for the requirements. This document only fixes HOW.

Current state that shapes the approach (measured):

- `queue-manager` has no persistence: "Design D1: no persistence, stateless BC"
  (`backend/src/@api/queue-manager/queue-manager.module.ts:4`); `aurora-drizzle-schema.ts:17` says
  "`queue-manager` has no aggregate modules". This change adds its first aggregate.
- The BC holds 9 queue names (`queue-registry.providers.ts:63-76`) and a retention map
  (`queue-registry.providers.ts:82-122`) built from `@config/bullmq/*-queue.constants.ts`.
- `BullBoardQueueInspectorAdapter` already owns one raw `bullmq` `Queue` per registered name and closes
  them on shutdown (`bull-board-queue-inspector.adapter.ts:126-141`).
- Read API: `QueueManagerReadResolver` under `@Auth('queue-manager.read')`
  (`flows/resolvers/queue-manager.resolver.ts:32`), schema in `flows/graphql/queue-manager.graphql`.
  Permissions live in the hand-written `queue-manager.seed.ts:20-51` (`access`, `read`, `operate`,
  `author`, `destroy`).
- BullMQ 5.79 facts used below:
  - `completed`/`failed` are sorted sets scored by `finishedOn` (`commands/moveToFinished-14.lua:172-173`).
  - Retention by count trims the oldest members of that set, inside the same script
    (`moveToFinished-14.lua:186`).
  - `processedOn` is overwritten at the start of EVERY attempt
    (`commands/includes/prepareJobForProcessing.lua:41`); `atm` (attempts made) is incremented on
    finish (`moveToFinished-14.lua:166`).
  - The job hash stores `timestamp` and `delay` at creation (`commands/includes/storeJob.lua:29-30`);
    a retry with backoff overwrites `delay` (`commands/moveToDelayed-12.lua:71`); `stc` is the
    stalled counter (`classes/job.js:196`).
  - No getter reads a set by score: `getJobs` paginates by index. Raw `ZRANGEBYSCORE` on
    `queue.keys.completed|failed` through `await queue.client` is required (`classes/queue-base.js:48-55`).
  - `getJobCounts()` with no arguments returns `active, completed, delayed, failed, paused,
    prioritized, waiting, waiting-children` (`classes/queue-getters.js:53-62`), one script call.
  - `getWorkersCount()` = number of Worker connections named for the queue (`queue-getters.js:473-476`).
  - `every` job schedulers start at an arbitrary phase (`commands/includes/getJobSchedulerEveryNextMillis.lua:8-33`).

## Goals / Non-Goals

**Goals:**

- Each `QueueLoadSnapshot` row is a detailed, aggregable photo of one queue over one bucket: enough to
  rebuild occupancy, throughput, latency, retries and backlog for any hour or day later.
- One read model computed in the backend; the widgets only render.

**Non-Goals:**

- Per-bucket percentiles (not re-aggregable over hours/days).
- Making the sweep queue itself inspectable or measured (see D1).
- Any change to `packages/core-back`, `packages/core-front` or `frontend/src/@aurora`.

## Decisions

### D1. Sweep mechanics

- **Queue and scheduler.** A dedicated queue `queue-manager-load-sweep` declared in a new
  `backend/src/@config/bullmq/queue-manager-queue.constants.ts` (name, retention `{ count: 100 }` for
  completed and failed, concurrency `1`), registered with `BullModule.registerQueue` inside
  `QueueManagerModule` (the module that already owns `forRootAsync`). A scheduler class
  (`OnApplicationBootstrap`, same shape as `sap-pull.scheduler.ts:28-62`) calls
  `upsertJobScheduler('queue-manager:load-sweep', { pattern: '*/5 * * * *' }, { name: 'load-sweep' })`.
  A `@Processor(QUEUE_MANAGER_LOAD_SWEEP_QUEUE, { concurrency })` worker in the same BC consumes it.
  BullMQ hands each scheduled job to one worker, so with N instances the sweep runs once per slot.
  - `pattern` over `every`: `every` starts at an arbitrary phase, so buckets would straddle clock
    hours. A 5-minute cron aligns buckets to :00, :05, … and each clock hour holds exactly 12 rows.
  - The sweep queue is NOT added to `QUEUE_NAMES_TOKEN`: it is the meter, not a measured workload, and
    it would add a permanent 0 % bar to the widget. Its failures are logged by the worker.
- **Bucket bounds.** `bucketEnd = floor(now, 5 min)`. `bucketStart` = `bucketEnd` of the queue's last
  row (read with the generated `find`, ordered by `bucketStart desc`); first run of a queue =
  `bucketEnd − 5 min`. If `bucketEnd ≤ cursor` (a late duplicate in the same slot) the queue is
  skipped. A unique index on `(queueName, bucketStart)` turns any double sweep into a visible insert
  error instead of double counting.
- **Range read.** Per queue and set: `ZRANGEBYSCORE <set> (bucketStart bucketEnd` (exclusive start,
  inclusive end), then ONE pipeline of `HMGET <jobKey> timestamp delay processedOn finishedOn atm stc`
  (`jobKey` from `queue.toKey(id)`), never `Job.fromId` (it loads `data`, which can be large). The
  worst case is bounded by retention: 1000 completed + 5000 failed ids per queue.
- **Gauges.** `getJobCounts()`, `getWorkersCount()` and `isPaused()` on the same `Queue` handle.
- **Where.** A new port `QUEUE_LOAD_READER_PORT` (`@app/queue-manager/domain/ports/`) returns plain
  measurement DTOs; `BullBoardQueueInspectorAdapter` implements it too (bound with `useExisting`),
  reusing its 9 `Queue` handles and shutdown hook instead of opening 9 more connections.
- **Boundary jobs.** A job is attributed whole to the bucket where it finishes (`finishedOn`), even if
  it started in an earlier bucket. Accepted approximation: a job longer than 5 min can push one
  bucket above 100 %; the hourly sum stays exact except at hour edges.
- **Downtime.** After a gap the next sweep writes ONE row from the cursor to `bucketEnd`. Rejected:
  splitting the gap into 5-min rows, because it invents rows (and hourly points) for hours when no
  process was running, contradicting the spec's "hour without rows → no point". Occupancy stays
  arithmetically correct because capacity uses the row's real duration (`capacityMs`). Trade-off in
  Risks.

### D2. Snapshot fields (YAML `blueprint/queue-manager/queue-load-snapshot.aurora.yaml`)

Filters applied to every candidate: (a) BullMQ gives it cheaply in the sweep, (b) it aggregates by
sum, max, min or count.

| Candidate | Verdict | Reason |
| --- | --- | --- |
| Job-count photo (waiting, prioritized, active, delayed, waiting-children, paused) | accept | one `getJobCounts()` call; gauges aggregate by max/min/last |
| Retained completed/failed set sizes | accept | same call; shows how close a set is to its retention count |
| Completed and failed counted separately | accept | sums; failure rate per hour/day |
| Busy ms split completed / failed | accept | sums; total = their sum, so no third column |
| Max job duration | accept | max of max is exact |
| Min job duration | reject | no reader question needs it |
| Queue wait (`processedOn − timestamp − delay`), sum and max | accept, first-attempt jobs only | for a retried job `processedOn` is the last attempt and `delay` the last backoff, so the value would mix retries into "wait" |
| Retried jobs and extra attempts | accept | `atm` is in the hash; makes visible the busy time of earlier attempts that this sweep cannot see |
| Stalled jobs (`stc > 0`) | accept | one more `HMGET` field; flags crashed or blocked workers |
| Workers, concurrency, slots | accept | spec requires them |
| Capacity ms (`slots × bucket duration`) | accept | makes occupancy a ratio of two sums at any granularity |
| Bucket start/end | accept | spec; bucket duration is derived, not stored |
| Retention-loss flag | accept | makes eviction before reading visible (rule below) |
| Paused flag | accept | explains zero throughput with growing backlog |
| Pending (`waiting + prioritized`) | reject as column | derived from the two stored gauges |
| Percentiles (p50/p95) | reject | not re-aggregable over hours or days |
| `getMetrics` | reject | counts per minute only, already covered by completed/failed |
| Rate-limit TTL, global concurrency | reject | no queue configures them |

`hasPossibleRetentionLoss` is true when `completedJobs ≥` the completed retention count, or
`failedJobs ≥` the failed retention count, or `bucketStart < bucketEnd − ` the smaller retention age,
or a job id read from a set had no hash any more. Each case means jobs of the window may have been
trimmed before the sweep read them. It flags; it does not correct.

| Field | Type | Nullable | Description |
| --- | --- | --- | --- |
| id | id | no | Primary key. |
| rowId | bigint (autoIncrement, unique) | no | Mandatory row number. |
| queueName | varchar(127) | no | Registered queue name. Unique together with `bucketStart` (`indexName: queue_manager_queue_load_snapshot_queue_bucket`). |
| bucketStart | dateTime | no | Exclusive start of the window; equals `bucketEnd` of the previous row of the queue. |
| bucketEnd | dateTime | no | Inclusive end, aligned to 5 min. |
| completedJobs | int | no | Jobs that finished as completed in the window. |
| failedJobs | int | no | Jobs that finished as failed (attempts exhausted) in the window. |
| completedBusyMs | bigint | no | Σ `finishedOn − processedOn` of completed jobs. |
| failedBusyMs | bigint | no | Σ `finishedOn − processedOn` of failed jobs. |
| maxJobDurationMs | bigint | yes | Longest `finishedOn − processedOn`; null with no jobs. |
| queueWaitMs | bigint | no | Σ `processedOn − timestamp − delay` over first-attempt jobs. |
| maxQueueWaitMs | bigint | yes | Max of the same; null with no first-attempt job. |
| retriedJobs | int | no | Finished jobs with `atm > 1`; wait sample = completed + failed − retried. |
| retryAttempts | int | no | Σ (`atm − 1`): attempts whose busy time is not measured. |
| stalledJobs | int | no | Finished jobs with `stc > 0`. |
| hasPossibleRetentionLoss | boolean | no | See rule above. |
| waitingJobs | int | no | Gauge at sweep time. |
| prioritizedJobs | int | no | Gauge at sweep time. |
| activeJobs | int | no | Gauge at sweep time. |
| delayedJobs | int | no | Gauge at sweep time. |
| waitingChildrenJobs | int | no | Gauge at sweep time. |
| pausedJobs | int | no | Gauge at sweep time. |
| retainedCompletedJobs | int | no | Size of the completed set at sweep time. |
| retainedFailedJobs | int | no | Size of the failed set at sweep time. |
| isPaused | boolean | no | Queue paused at sweep time. |
| concurrency | smallint | no | Declared concurrency (D3). |
| workers | smallint | no | `getWorkersCount()` at sweep time. |
| slots | int | no | `concurrency × workers`. |
| capacityMs | bigint | no | `slots × (bucketEnd − bucketStart)`. |
| createdAt | dateTime | yes | Insert time. |
| updatedAt | dateTime | yes | Kept because the generated create path stamps it; never changes (insert-only). |

`deletedAt` is omitted: deletes are physical in this codebase and the precedent
`blueprint/o-auth/session.aurora.yaml` omits it. Module: `hasTenant: false`, `hasOAuth: true`,
`hasAuditing: false`.

### D3. Denominator: one concurrency declaration per queue

- Each `@config/bullmq/*-queue.constants.ts` gains `<QUEUE>_CONCURRENCY = 1` beside the retention
  constants.
- `QUEUE_REGISTRY_PROVIDERS` gains `QUEUE_CONCURRENCY_TOKEN` (`Record<string, number>`, `satisfies`
  like `QUEUE_RETENTION_TOKEN`), declared in `domain/ports/queue-registry.token.ts`.
- Each of the 9 workers changes `@Processor(NAME)` to `@Processor(NAME, { concurrency: NAME_CONCURRENCY })`
  (signature in `@nestjs/bullmq` `processor.decorator.d.ts:34`).
- `slots = concurrency × workers`. `workers = 0` → `slots = 0`, `capacityMs = 0`; the read model never
  divides by it and reports `NO_WORKERS`.

### D4. Computations (backend, pure functions)

All computations are pure functions in `@app/queue-manager/queue-load-snapshot/shared/functions/`,
called by a read service; the resolver and the widgets do no arithmetic.

- Input: the latest 13 rows per registered queue (9 generated `get` calls, `order bucketStart desc`,
  `limit 13`, indexed).
- `occupancy = Σ(completedBusyMs + failedBusyMs) / Σ capacityMs` over the latest 12 rows (fewer if
  fewer exist). Returned as a ratio; the UI formats percent.
- `pending = waitingJobs + prioritizedJobs` of the latest row. The reference is the row whose
  `bucketEnd = latest.bucketEnd − 60 min`. `isPendingGrowing = latest pending > reference pending`. No
  reference row (first hour, or a gap) → not growing.
- State: latest `slots = 0` or `Σ capacityMs = 0` → `NO_WORKERS`; `occupancy < 0.70` → `RELAXED`;
  growing → `SATURATED`; else `BUSY`. Threshold is a constant `QUEUE_LOAD_BUSY_THRESHOLD = 0.7`. UI
  labels: Holgada, Ocupada, Saturada, Sin workers. A queue with no rows yet returns null
  occupancy and null state.
- Time to drain = `pending × (Σ busy / Σ jobs) / slots` over the same 12 rows; null when jobs = 0 and
  pending > 0, or slots = 0; 0 when pending = 0.
- Worst queue = highest occupancy among queues with a numeric occupancy; tie → larger pending. Never an
  average.

### D5. History read

The Query DSL cannot express it. `aggregation.groupBy` takes field names or dot-paths, with no
expression such as `date_trunc` (`catalyst-query-dsl` references, "aggregation block"), and the
daily peak is a two-level roll-up (max of hourly ratios), which a single `aggregation` block cannot
express. Report-engine cubes are rejected: this is one fixed read feeding one widget, not a curated
report a user composes, and a cube would add a catalog entry and a seed for a single consumer.

Decision: one hand-written method on the generated Drizzle repository (marked "Manually maintained",
same as `tools-drizzle-mailbox.repository.ts:42-64`), with bound parameters only:

```
hourly:  SELECT queue_name, date_trunc('hour', bucket_start) AS at,
                sum(completed_busy_ms + failed_busy_ms)::float / nullif(sum(capacity_ms), 0) AS occupancy
         FROM queue_manager_queue_load_snapshot
         WHERE bucket_start >= $from GROUP BY 1, 2
daily:   SELECT queue_name, date_trunc('day', at, $timezone) AS at, max(occupancy)
         FROM (<hourly>) h GROUP BY 1, 2
```

- Range → resolution lives in the backend: `DAY_1`, `DAYS_7` → hourly; `DAYS_15`, `DAYS_30` → daily
  peak. An hour with no rows yields no point; `nullif` yields null for an hour of only `NO_WORKERS` rows.
- Timezone of the day boundary: `@Timezone()` from `@aurorajs.dev/core-back` (header `X-Timezone`,
  fallback `process.env.TZ`), the existing convention of generated resolvers.
- Volume: 30 d × 288 rows × 9 queues ≈ 78 k rows scanned through the `(queueName, bucketStart)` index.

### D6. Read API and permissions

Added to `flows/graphql/queue-manager.graphql` and to `QueueManagerReadResolver` (already
`@Auth('queue-manager.read')`), each delegating to an application service:

```
enum QueueManagerQueueLoadState { RELAXED BUSY SATURATED NO_WORKERS }
enum QueueManagerQueueLoadHistoryRange { DAY_1 DAYS_7 DAYS_15 DAYS_30 }
type QueueManagerQueueLoad { queueName, measuredAt, occupancy: Float, state, pending: Int!,
  isPendingGrowing: Boolean!, timeToDrainMs: Float, slots: Int!, hasPossibleRetentionLoss: Boolean! }
type QueueManagerQueueLoadOverview { queues: [QueueManagerQueueLoad!]!, worst: QueueManagerQueueLoad }
type QueueManagerQueueLoadHistorySeries { queueName: String!, points: [{ at, occupancy: Float }] }
Query.queueManagerGetQueueLoad: QueueManagerQueueLoadOverview!
Query.queueManagerGetQueueLoadHistory(range: QueueManagerQueueLoadHistoryRange!): [QueueManagerQueueLoadHistorySeries!]!
```

No new permission. The generated module exposes no API (D7), so no `queueManager.queueLoadSnapshot.*`
permission exists either.

### D7. Generation and the stale YAMLs

- YAML: as D2, plus `excludedOperations` that keep only `create`, `find` and `get` in the app layer
  and remove every operation from the api layer, following `blueprint/o-auth/session.aurora.yaml:46-77`.
  `excludedFiles: ['src/@api/**']` is rejected: it skips ALL `@api` emission
  (`packages/cli/src/generator/handlers/back.handler.ts:719`), including the module `.graphql` that
  produces the `@api/graphql` types the generated repository imports.
- Command (after `pnpm cli:build`):
  `catalyst generate back module --name=queue-manager/queue-load-snapshot`, then
  `pnpm db:generate --name add-queue-load-snapshot` (the CLI never writes migrations).
- Stale YAMLs are NOT materialized. `generate` loads only the `--name` schema and its own lock files
  (`packages/cli/src/commands/generate/index.ts:102-104`). The only BC-wide read is the cross-BC
  relation discovery (`cross-bc-relations-discovery.ts:46-60`), read-only, and `queue.aurora.yaml` /
  `job-registry.aurora.yaml` declare no `relationship`.
- What the regen DOES touch at BC level, and the action for each:
  - `queue-manager.seed.ts`: `addSeedPermissions` appends a `queueManager.queueLoadSnapshot.*` block
    whenever none exists (`code-writer.ts:221-250`), on every regen. Revert that hunk every time (spec:
    no new permission).
  - `@api/queue-manager/queue-manager.module.ts`: the generated repository/handlers/services are
    appended to the providers. Keep them, and correct the D1 comment to "persists `QueueLoadSnapshot`;
    everything else reads Redis live".
  - New `@app/queue-manager/index.ts` and `queue-manager.relations.ts`, and registration in
    `@config/drizzle/aurora-drizzle-schema.ts`. Keep them, fix its line-17 comment, and update
    `perBcSchemas` in `aurora-drizzle-schema.spec.ts` by hand (first aggregate of a BC).
- `blueprint/queue-manager/CONTEXT.md`: rewrite to the current state. It is a stateless inspector over
  BullMQ plus one persisted aggregate, `queue-load-snapshot`, with the sweep and the load states. Mark
  `queue` and `job-registry` as declared but never generated.

### D8. Frontend widgets

- Files under `frontend/src/app/domains/admin/apps/queue-manager/widgets/`:
  `queue-manager.widgets.ts` (two `provideWidget` calls, lazy `component` thunks,
  `permission: 'queue-manager.read'`, `category: WIDGET_CATEGORY.SYSTEM`), `queue-load.widget.ts`,
  `queue-load-history.widget.ts`, `queue-load.graphql.ts`, and pure ECharts option builders with specs.
  `queueManagerWidgetProviders` is spread in `src/app/aurora-widget.providers.ts`.
- Rendering reuses `AuroraChart` (`@aurora/components/chart`), the component behind
  `reporting.report-series`. It registers only bar/line/pie/scatter (`chart.component.ts:24-35`), so
  each widget file calls `use([GaugeChart])` / `use([MarkLineComponent])` from `echarts` itself. The
  registry is global and the call stays in the lazy chunk, so `@aurora` is not touched.
- Widget 1: gauge (0–100, green → red bands, 70 marked) for `worst`, plus one ECharts horizontal bar
  per queue with percent and state, "Sin workers" in place of the percent.
- Widget 2: one line per queue, a `markLine` at 70 %, and a Spartan toggle group (1 d / 7 d / 15 d /
  30 d) that refetches.
- Refresh: both implement `RefreshableWidget`. Widget 1 also refetches every 5 min (the sweep cadence)
  while the document is visible. Widget 2 refetches on range change or manual refresh.
- i18n: titles and descriptions in the `dashboard` scope (`dashboard.widgets.queueManager.QueueLoad`,
  `QueueLoadDescription`, `QueueLoadHistory`, `QueueLoadHistoryDescription`). States, range labels and
  "Sin workers" go in the `queue-manager` scope via `provideTranslocoScope('queue-manager')`, as the
  reporting widgets do. `es` and `en`.

### D9. Sentry split (AC #5)

- `@sentry/nestjs` 10.x ships `SentryNestBullMQInstrumentation`. It wraps `@Processor.process`, opens
  one span per job and captures errors
  ([types](https://cdn.jsdelivr.net/npm/@sentry/nestjs@10.49.0/build/types/integrations/sentry-nest-bullmq-instrumentation.d.ts)).
- Sentry Queues insights measure per-message latency and processing time from SAMPLED spans
  ([docs](https://docs.sentry.io/platforms/javascript/guides/nestjs/tracing/instrumentation/queues-module/)).
  They measure neither worker occupancy nor queue depth.
- Split: Sentry diagnoses an individual job (why it was slow, why it failed). This indicator is the
  aggregated capacity and scaling signal (occupancy, backlog, drain time, history).
- The two do not overlap. Sentry is not installed and stays out of scope.

### D10. Harness rules

- HR-MODULES-001 COMPLY: the aggregate is generated into the existing `QueueManagerModule`; no new
  `@api/**/*.module.ts`.
- HR-CODEGEN-001 COMPLY: hand edits to generated files (repository method, module providers) stay in
  place and are reconciled per hunk through `.origin`.
- HR-FLOWS-001 COMPLY: the read API extends the existing `flows/` barrel (`resolvers/`, `graphql/`); no
  flow module.
- HR-PERSISTENCE-001 COMPLY: insert-only; no update handler is written.
- HR-BRIDGES-003 COMPLY: no cross-BC relation. Workers import concurrency from `@config/bullmq`, which
  they already do for queue names.
- HR-BARRELS-005 COMPLY: imports through module barrels.
- HR-ACL-001 COMPLY: BullMQ hash fields are parsed inside the adapter into port DTOs; no
  `as unknown as`.
- HR-PORTS-001: not engaged. No file under `backend/src/@aurora/**` or `frontend/src/@aurora/**`
  changes (see D8 for the ECharts registration).

### D11. Test strategy

TDD, test first.

- Backend: `pnpm --filter aurora-back test src/@app/queue-manager/`.
  - Pure functions: occupancy, state, trend, drain, worst queue, sweep summarization from hash fields,
    retention flag.
  - Sweep service with a fake reader port and a fake repository: cursor, first run, gap, skipped
    duplicate, bucket continuity.
  - Registry spec: a concurrency entry for every queue.
  - Resolver auth-metadata spec for the two new queries.
  - The history SQL needs Postgres: acceptance test in `backend/test/acceptance/queue-manager/`.
- Frontend: `pnpm --filter aurora-front exec ng test --include='**/queue-manager/widgets/**'` (option
  builders, state labels, range switch).

## Risks / Trade-offs

- [Retention ceiling: a queue finishing more than 1000 jobs in 5 min loses jobs before the sweep]
  → today's capacity is about 1200/h per queue, so this cannot happen yet. If it does,
  `hasPossibleRetentionLoss` shows it per row. Knobs: higher `removeOnComplete.count` or a shorter
  pattern.
- [Busy time of retried attempts is invisible, because `processedOn` is overwritten per attempt]
  → occupancy reads low for queues that retry (SAP sync allows 5 attempts). `retryAttempts` shows how
  much is missing. Deliberately deferred until an incident shows the gap matters. Extension path
  (additive, the sweep stays the single writer): a `failed` worker hook adds `now − processedOn` of
  each attempt that will be retried to a per-queue Redis counter (`HINCRBY`); the sweep reads and
  resets it into a new `retryBusyMs` column (default 0) and adds it to busy time.
- [Downtime dilution: the single gap row adds capacity for a period with no process]
  → for up to 1 h after a restart, last-hour occupancy reads low, and the hourly point of the hour
  where the gap starts reads low. It is visible as a row longer than 5 min. It corrects itself after 12
  sweeps.
- [Every regen re-appends module permissions to the hand-written seed]
  → revert per D7. The `catalyst-regen-review` hook already reports seed changes after each `generate`.
- [Workers are counted at one instant per bucket] → a worker that restarts inside a bucket is not
  seen. Accepted: the count changes only on deploy or crash.

## Migration Plan

1. Deploy runs the new Drizzle migration (migrate-on-boot). On boot the scheduler upserts
   `queue-manager:load-sweep`. The first rows appear within 5 min. History fills from then on: there
   is no backfill, because BullMQ keeps no durations beyond the retained sets.
2. Run `pnpm test:packager` before pushing: the BC gains a relations import in
   `aurora-drizzle-schema.ts`.
3. Rollback: revert the code and call `removeJobScheduler('queue-manager:load-sweep')` once (or
   obliterate the sweep queue). The table is inert and can be dropped by a later migration. Worker
   concurrency stays 1 in both directions.
