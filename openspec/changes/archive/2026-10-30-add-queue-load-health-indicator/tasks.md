## 1. Concurrency declaration (queue-connection)

Backend test command for this change: `pnpm --filter aurora-back test src/@app/queue-manager/`.

- [x] 1.1 TDD red: extend the registry spec (`backend/src/@app/queue-manager/queue-registry.providers.spec.ts`, create it if absent) so every registered queue name has a `QUEUE_CONCURRENCY_TOKEN` entry equal to its `<QUEUE>_CONCURRENCY` constant; run `pnpm --filter aurora-back test src/@app/queue-manager/` and see it fail
- [x] 1.2 Add `<QUEUE>_CONCURRENCY = 1` beside the retention constants in each of the 9 `backend/src/@config/bullmq/*-queue.constants.ts`; verify with `pnpm --filter aurora-back build` (type check)
- [x] 1.3 Declare `QUEUE_CONCURRENCY_TOKEN` (`Record<string, number>`) in `backend/src/@app/queue-manager/domain/ports/queue-registry.token.ts` and provide it in `queue-registry.providers.ts` with `satisfies`, like `QUEUE_RETENTION_TOKEN`; verify the 1.1 test passes
- [x] 1.4 Change `@Processor(NAME)` to `@Processor(NAME, { concurrency: NAME_CONCURRENCY })` in the 9 workers (`sap-sync-worker.ts`, `sap-pull-worker.ts` and the 7 `business-partner-portal` workers listed by `grep -rln "@Processor(" backend/src`); verify the build passes and no `@Processor(` is left without options. Behavior is unchanged (all values 1); BR-BPP-SUPPLIER-DOCUMENT-007 and BR-SAP-EVENT-LOG-001 stay untouched

## 2. Aggregate generation (YAML, codegen, migration, docs)

No TDD in this section: generated files carry `@aurora-catalyst-generated` and are covered at template level.

- [x] 2.1 Write `blueprint/queue-manager/queue-load-snapshot.aurora.yaml` exactly per design D2 (fields, unique index on `queueName` + `bucketStart` with `indexName: queue_manager_queue_load_snapshot_queue_bucket`, `hasTenant: false`, `hasOAuth: true`, `hasAuditing: false`) and `excludedOperations` per D7 (app keeps `create`, `find`, `get`; api removes all), following `blueprint/o-auth/session.aurora.yaml`; verify it validates against the aurora schema (catalyst-schema skill)
- [x] 2.2 Run `pnpm cli:build`, then `node packages/cli/bin/run.js generate back module --name=queue-manager/queue-load-snapshot`; verify the generated files exist under `backend/src/@app/queue-manager/queue-load-snapshot/` and that `queue` and `job-registry` were not materialized
- [x] 2.3 Reconcile `.origin` files per hunk (catalyst-cli skill); revert the appended `queueManager.queueLoadSnapshot.*` permission block in `backend/src/@app/queue-manager/queue-manager.seed.ts` (spec: no new permission); verify `git diff` of the seed is empty
- [x] 2.4 Keep the generated providers in `backend/src/@api/queue-manager/queue-manager.module.ts` and rewrite its D1 comment to "persists `QueueLoadSnapshot`; everything else reads Redis live"; fix the line-17 comment in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`; update `perBcSchemas` by hand in `aurora-drizzle-schema.spec.ts`; run `pnpm --filter aurora-back test src/@config/drizzle/` and verify it passes
- [x] 2.5 Generate the migration with `pnpm db:generate --name add-queue-load-snapshot` (never hand-edit `migration.sql`); verify the new folder under `backend/src/database/migrations/drizzle/` holds one `CREATE TABLE` plus the unique index, and `pnpm db:check` passes
- [x] 2.6 Rewrite `blueprint/queue-manager/CONTEXT.md` to the current state (stateless inspector over BullMQ plus the persisted `queue-load-snapshot`, the sweep and the load states; `queue` and `job-registry` marked declared but never generated); verify by reading it back against design D7

## 3. Reader port (adapter)

- [x] 3.1 TDD red: write `bull-board-queue-inspector.adapter.spec.ts` cases (fake `Queue` handle) for the new port: set-by-score range read with exclusive start and inclusive end, one `HMGET` pipeline of `timestamp delay processedOn finishedOn atm stc`, gauges from `getJobCounts()`, `getWorkersCount()` and `isPaused()`, and a missing hash reported as retention loss; run the scoped command and see it fail
- [x] 3.2 Declare `QUEUE_LOAD_READER_PORT` and its measurement DTOs in `backend/src/@app/queue-manager/domain/ports/`, exported through the barrel; verify the build passes
- [x] 3.3 Implement the port in `backend/src/@app/queue-manager/infrastructure/adapters/bull-board-queue-inspector.adapter.ts`, reusing its 9 `Queue` handles (raw `ZRANGEBYSCORE` through `await queue.client`, never `Job.fromId`; hash fields parsed into DTOs, no `as unknown as`); bind it with `useExisting`; verify the 3.1 tests pass

## 4. Pure computations (`backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/`)

Each task: write the spec first, run `pnpm --filter aurora-back test src/@app/queue-manager/`, see it fail, then implement and see it pass. The two new business rules are not yet in the catalog, so no `@rule` citation exists to add; they are crystallized by task 8.8.

- [x] 4.1 `summarizeFinishedJobs`: completed/failed counts and busy ms, max duration, first-attempt queue wait excluding retries and intended `delay`, `retriedJobs`, `retryAttempts`, `stalledJobs`
- [x] 4.2 `hasPossibleRetentionLoss`: completed or failed set at its retention count, window older than the smaller retention age, or a job hash missing
- [x] 4.3 `computeOccupancy` over the latest 12 rows (fewer allowed, idle queue = 0, zero capacity = null)
- [x] 4.4 `computePendingTrend` (pending = waiting + prioritized; reference row at `bucketEnd - 60 min`; no reference = not growing) and `computeLoadState` with `QUEUE_LOAD_BUSY_THRESHOLD = 0.7` (`RELAXED`, `BUSY`, `SATURATED`, `NO_WORKERS`, null for a queue without rows)
- [x] 4.5 `computeTimeToDrain` (null when jobs = 0 and pending > 0 or slots = 0; 0 when pending = 0) and `pickWorstQueue` (highest numeric occupancy, tie by larger pending, never an average)
- [x] 4.6 Export the functions through the module barrel; verify the whole scoped suite passes

## 5. Sweep (queue, scheduler, worker)

- [x] 5.1 Create `backend/src/@config/bullmq/queue-manager-queue.constants.ts` (`queue-manager-load-sweep`, retention `{ count: 100 }` for completed and failed, concurrency 1); verify the build passes. The queue is NOT added to `QUEUE_NAMES_TOKEN`
- [x] 5.2 TDD red: sweep service spec with a fake reader port and a fake repository covering `bucketEnd = floor(now, 5 min)`, first run (`bucketEnd - 5 min`), cursor from the last row, gap after downtime (one row from cursor to `bucketEnd`), late duplicate skipped, bucket continuity, `capacityMs = slots x duration`, `workers = 0` gives `slots = 0`; run the scoped command and see it fail
- [x] 5.3 Implement the sweep service in `backend/src/@app/queue-manager/` (last row via the generated `find` ordered by `bucketStart desc`, measure each registered queue through the port, insert with the generated `create`); verify the 5.2 spec passes
- [x] 5.4 TDD red then green: scheduler spec, then the scheduler (`OnApplicationBootstrap`, same shape as `sap-pull.scheduler.ts`) calling `upsertJobScheduler('queue-manager:load-sweep', { pattern: '*/5 * * * *' }, { name: 'load-sweep' })`
- [x] 5.5 Add the `@Processor(QUEUE_MANAGER_LOAD_SWEEP_QUEUE, { concurrency })` worker that calls the sweep service and logs failures; register the queue with `BullModule.registerQueue` and the scheduler and worker in `QueueManagerModule`; verify the scoped suite and `pnpm --filter aurora-back build` pass

## 6. History read, read API and permissions

- [x] 6.1 TDD red: acceptance test `backend/test/acceptance/queue-manager/queue-load-history.e2e-spec.ts` against Postgres (hourly point, hour without rows yields no point, null for an hour of only `NO_WORKERS` rows, daily peak = max of hourly ratios in the request timezone); run it per the repo e2e convention and see it fail
- [x] 6.2 Add the hand-written, bound-parameter SQL method (hourly and daily roll-up, design D5) to the generated Drizzle repository of `queue-load-snapshot`, marked "Manually maintained"; verify the 6.1 test passes
- [x] 6.3 TDD red then green: read service spec for `queueManagerGetQueueLoad` (latest 13 rows per queue via the generated `get`, section 4 functions only) and for the range mapping (`DAY_1`, `DAYS_7` hourly; `DAYS_15`, `DAYS_30` daily peak); then implement the services
- [x] 6.4 TDD red then green: resolver auth-metadata spec (both new queries carry `@Auth('queue-manager.read')`), then extend `flows/graphql/queue-manager.graphql` and `QueueManagerReadResolver` per design D6 (`@Timezone()` on the history query); verify with the scoped command
- [x] 6.5 Verify `queue-manager.seed.ts` still declares only the existing permissions (no `queueManager.queueLoadSnapshot.*`)

## 7. Frontend widgets and i18n

Frontend test command: `pnpm --filter aurora-front exec ng test --include='**/queue-manager/widgets/**/*.spec.ts'`.

- [x] 7.1 TDD red: specs for the pure ECharts option builders (gauge 0-100 with 70 marked and green-to-red bands; horizontal bar per queue with percent and state, "Sin workers" instead of the percent; one line per queue with a `markLine` at 70 %; range-to-label mapping) under `frontend/src/app/domains/admin/apps/queue-manager/widgets/`; run the frontend command and see it fail
- [x] 7.2 Implement the option builders and `queue-load.graphql.ts` (the two queries); verify the 7.1 specs pass
- [x] 7.3 TDD red then green: component specs, then `queue-load.widget.ts` (5-min refetch only while the document is visible, `RefreshableWidget`) and `queue-load-history.widget.ts` (Spartan toggle group 1 d / 7 d / 15 d / 30 d refetching on change); components only render, no arithmetic; reuse `AuroraChart`, calling `use([GaugeChart])` / `use([MarkLineComponent])` from `echarts` in the widget file; no file under `frontend/src/@aurora` changes
- [x] 7.4 Add `queue-manager.widgets.ts` (two `provideWidget` calls, lazy `component` thunks, `permission: 'queue-manager.read'`, `category: WIDGET_CATEGORY.SYSTEM`) and spread `queueManagerWidgetProviders` in `frontend/src/app/aurora-widget.providers.ts`; verify with `pnpm --filter aurora-front build` and the scoped frontend tests
- [x] 7.5 Add i18n in `es` and `en`: titles and descriptions in the `dashboard` scope (`dashboard.widgets.queueManager.QueueLoad`, `QueueLoadDescription`, `QueueLoadHistory`, `QueueLoadHistoryDescription`); states, range labels and "Sin workers" in the `queue-manager` scope via `provideTranslocoScope('queue-manager')`; verify with `pnpm dev` from the worktree that both widgets render with no missing-key warnings

## 8. Verification gates

- [x] 8.1 Run the scoped tests: `pnpm --filter aurora-back test src/@app/queue-manager/`, the acceptance test of 6.1 and the frontend command of section 7; all green
- [x] 8.2 Run Prettier and barrels lint on the diff (`pnpm hr:lint-barrels` and Prettier over the touched backend and frontend files) and `pnpm test:packager` (the BC gains a relations import in `aurora-drizzle-schema.ts`, design Migration Plan step 2); all green
- [x] 8.3 SPEC CONFORMITY in fresh context by a read-only verifier (not the implementer): walk every requirement and scenario of the three delta specs (`queue-connection`, `queue-load-measurement`, `queue-load-widgets`) and classify each as implemented, partial or missing with file:line and the covering test; send any partial or missing item back to implementation before 8.4
- [x] 8.4 `/security-review` over the diff in fresh context (two new GraphQL read queries, permission wiring, raw SQL read); fix confirmed findings
- [x] 8.5 `judgment-day` with two blind judges (Complex): orchestrator verifies every severe finding, fix, one scoped re-judge; judges also check test quality (would each new test fail if the logic broke). `/code-review high` is not added: the diff does not touch `packages/`
- [x] 8.6 Tick every Backlog acceptance criterion of T-320 (#1 to #5) with evidence (#5 points to design D9) before opening the PR
- [x] 8.7 Open the PR to `main` from `task/T-320` (conventional commits)
- [x] 8.8 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new rules declared in the proposal (occupancy and load state; worst queue as global indicator)
