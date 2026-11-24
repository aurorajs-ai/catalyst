## 1. Failing tests (red)

Runner: `pnpm --filter aurora-back test` scoped to the touched specs. Worker tests call `dispatch()` / `onWorkerFailed()` directly (ESM + `@Processor` ts-jest limitation).

- [x] 1.1 Write failing test: `EventLogService.markProcessed(eventId, attempts)` sets `status = PROCESSED`, `attempts = <given>`, and `lastAttemptAt != null`.
- [x] 1.2 Write failing test: `EventLogService.markDeadLettered(eventId, attempts)` sets `status = DEAD_LETTERED`, `attempts = <real count, e.g. 5>` (NOT `1`), and `lastAttemptAt != null`.
- [x] 1.3 Write failing test: worker success path threads `job.attemptsMade` into `markProcessed`; exhausted `onWorkerFailed` threads `job.attemptsMade` into `markDeadLettered`.
- [x] 1.4 Write failing test: a transient (non-exhausted) failure performs **no** EventLog write (row stays `RECEIVED`, `attempts = 0`, `lastAttemptAt = null`).
- [x] 1.5 Run the scoped suite and confirm the new tests fail for the right reason.

## 2. Implementation (green)

- [x] 2.1 Spike: confirm exactly when BullMQ increments `job.attemptsMade` (off-by-one), so the stored value reads as a human expects ("3 attempts" = 3); lock the mapping the tests assert.
- [x] 2.2 `EventLogService.markProcessed(eventId, attempts)` — set `status = PROCESSED`, `attempts`, and `lastAttemptAt = now`.
- [x] 2.3 `EventLogService.markDeadLettered(eventId, attempts)` — set `status = DEAD_LETTERED`, `attempts = <real count>` (drop the `+1` flag), keep `lastAttemptAt = now`.
- [x] 2.4 `sap-sync-worker.ts` — thread `job.attemptsMade` from `process(job)` → `dispatch(event, connectionId, attemptsMade = 1)` → `markProcessed` / `markDeadLettered`; preserve the defaulted-param test seam.
- [x] 2.5 Run the scoped suite green; refactor for clarity (keep transient-failure no-write path intact).

## 3. Schema & migration

- [x] 3.1 Reconcile the YAML field descriptions of `attempts` and `lastAttemptAt` in `blueprint/sap-integration/sap-event-log.aurora.yaml` to describe the terminal-snapshot behaviour (not a per-retry increment).
- [x] 3.2 Declare an index on `status` in the YAML; run `catalyst generate` for the `sap-event-log` module and review the regeneration diff (`.origin` reconcile, HR-CODEGEN-001 — no shadow module).
- [x] 3.3 Declare the single-column `status` index declaratively in YAML/model (applied by the existing `sequelize.sync({ alter: true })` bootstrap, like every other model) — NO bespoke runtime migration (the initial `OnApplicationBootstrap` hook was removed as off-convention + redundant). Composite `(status, connectionId, entityType)` deferred to the panel change. Rollback: remove the declaration.

## 4. Quality gate (fresh context, NOT the implementer)

- [x] 4.1 Run `/code-review` over the change diff (Medium tier); judge test quality (would each test fail if the logic broke?) and fix confirmed findings before archive. — Fresh-context review verdict: SHIP. Off-by-one verified against bullmq@5.79.0 source; tests assert real values (no theater); migration idempotent on Postgres; HR-ACL-001/HR-FLOWS-001/HR-CODEGEN-001/HR-MODULES-001 all COMPLY. No confirmed findings; nits only.

## 5. Post-archive

- [x] 5.1 (Optional) Add an `@rule BR-SAP-EVENT-LOG-001` JSDoc citation in `EventLogService` once the rule is promoted.
- [x] 5.2 After `/opsx:archive`, run `/business-rules:promote` to crystallize the new `BR-SAP-EVENT-LOG-001` (`sap-integration/sap-event-log` — durable outcome recording semantics) into the catalog.
