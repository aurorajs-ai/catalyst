## Context

`SapEventLog` is the durable, append-only inbox for SAP Event Mesh CloudEvents. Beyond idempotency (`eventId` UNIQUE) and replay (`payload`), it carries the per-event processing lifecycle: `status` (`RECEIVED` → `PROCESSED` / `DEAD_LETTERED`), `attempts`, and `lastAttemptAt`. The hand-written orchestration lives in two files:

- `application/workers/sap-sync-worker.ts` — the BullMQ `@Processor`. `process(job)` delegates to `dispatch(event, connectionId)`; `@OnWorkerEvent('failed')` decides transient-vs-exhausted.
- `application/services/event-log.service.ts` — `markProcessed(eventId)` and `markDeadLettered(eventId)` mutate the row.

The frontier with BullMQ is already correct: transient failures `return` from `onWorkerFailed` **without touching the DB**, and only the two terminal transitions write. The defect is purely in *what* they write: `markDeadLettered` does `attempts = (row.attempts ?? 0) + 1` (always `1`, ignoring the real `job.attemptsMade` available at line 159) and is the *only* writer of `lastAttemptAt`, so successful events keep it `NULL`. The upcoming monitoring panel will read these fields, so the misreporting must be fixed first.

## Goals / Non-Goals

**Goals:**

- Persist the **real** `job.attemptsMade` into `attempts` at both terminal transitions (success and exhaustion).
- Write `lastAttemptAt` at both terminal transitions, so `NULL` unambiguously means "`RECEIVED`, no terminal attempt yet".
- Keep `status` as the sole success/dead-letter discriminator; add a `status` index to back the panel's filters.
- Reconcile the YAML field descriptions with the actual terminal-snapshot behaviour.
- Preserve the existing no-drift frontier and the direct-call test seam on `dispatch()`.

**Non-Goals:**

- The live BullMQ queue panel (separate, larger change).
- Per-retry DB writes (would reintroduce drift).
- New columns or a `deadLettered` boolean.
- Retroactive correction of rows already written under the old semantics (forward-only).

## Decisions

**D1 — Thread `job.attemptsMade` through `dispatch()` as a defaulted parameter.** The Job object only exists in `process(job)`. We pass `job.attemptsMade` into `dispatch(event, connectionId, attemptsMade = 1)` and into `markProcessed(eventId, attempts)` / `markDeadLettered(eventId, attempts)`. Rationale: keeps the public `dispatch()` seam that tests call directly (the `@Auth`/ESM + `@Processor` ts-jest limitation means the worker is unit-tested via `dispatch()`/`onWorkerFailed()` directly, not through a `TestingModule`). Alternative — read `attemptsMade` inside the services — rejected: the services have no access to the Job and must stay transport-agnostic.

**D2 — Write the outcome at BOTH terminal transitions.** `markProcessed` gains `attempts` + `lastAttemptAt`; `markDeadLettered` switches from `+1` to the real count and keeps `lastAttemptAt`. Alternative — fix only the dead-letter path — rejected: it loses the "succeeded on attempt N" soft-failure signal, which is a primary health indicator for the panel.

**D3 — `status` is the only discriminator; no `deadLettered` column.** Outcome (`status`) and effort (`attempts`) are orthogonal axes; the rich views ("recovered after retries" = `PROCESSED AND attempts > 1`, "stuck" = `RECEIVED AND lastAttemptAt IS NULL`) emerge from their combination. A boolean would duplicate `status` and create a second source of truth that can desync — the same no-double-bookkeeping principle applied to our own schema. This corrects an existing redundancy: today's `attempts`-as-flag was already implied by `status`.

**D4 — `status` index declared declaratively (no bespoke runtime migration); composite deferred.** The single-column `status` index IS expressible in YAML (`index: true`), which regenerates it into the model's `indexes` array. The project already creates model-declared indexes through `BootstrapService` → `sequelize.sync({ alter: true })` — the same path every other model uses. Decision: declare the index in the YAML/model and rely on that sync; do NOT add a runtime `addIndex` hook. A startup-hook migration was implemented first and then **removed**: it would have been the only such migration in the codebase (off-convention) and a second source of truth duplicating the model declaration. The future composite `(status, connectionId, entityType)` — which YAML cannot express — will be a hand-edit to the generated model's `indexes` array (edit-generated + `.origin`, HR-CODEGEN-001), still not a runtime hook. Deferred until the panel's query patterns are known. Caveat: this relies on `sync` being enabled in each environment; if production runs with `DATABASE_SYNCHRONIZE` off, that is a project-wide schema-management concern affecting every model's indexes, not this change.

**D5 — YAML edit forces a `catalyst generate` of the `sap-event-log` module (HR-CODEGEN-001 COMPLY).** Reconciling the descriptions and declaring the `status` index regenerate the module's `field-schema`/model. We edit the generated files directly and let `.origin` reconcile — no shadow module (HR-MODULES-001). The hand-written services/worker are not generated and are edited directly.

**D6 — Test strategy & runner (TDD active).** Runner: `pnpm --filter aurora-back test` scoped to the touched specs (`sap-sync-worker.spec.ts` and the `EventLogService` spec), not the whole suite. Sequence test-first: (1) `EventLogService.markProcessed` sets `status=PROCESSED`, `attempts=<given>`, `lastAttemptAt!=null`; (2) `markDeadLettered` sets `status=DEAD_LETTERED`, `attempts=<real count>` (not `1`), `lastAttemptAt!=null`; (3) worker threads `job.attemptsMade` into both; (4) transient failure writes nothing. Worker tests call `dispatch()`/`onWorkerFailed()` directly per the ESM gotcha.

## Risks / Trade-offs

- **BullMQ `attemptsMade` off-by-one** → the exact value (whether it counts the current attempt) must be verified at apply with a focused test, so "3 attempts" stores `3`; the spec scenarios assume the human reading.
- **`catalyst generate` drift** → generated backend files may have diverged from the current template (known project hazard where a `ConflictException` can mask `TypeError`s). Mitigation: compare the template before/after, review the regeneration diff for the `sap-event-log` module, do not blindly accept.
- **Non-atomic find-then-update** in `markProcessed`/`markDeadLettered` → pre-existing; the SAP queue processes one job at a time per queue, so the race window is negligible. Out of scope here.
- **Forward-only correction** → rows already written under the old semantics keep `attempts ∈ {0,1}`. Acceptable: the panel ships after this change; historical noise is bounded and not worth a data backfill.

## Migration Plan

1. The single-column index on `SapEventLog.status` ships declaratively (YAML `index: true` → model `indexes`), applied by the existing `sequelize.sync({ alter: true })` bootstrap. Rollback: remove the declaration (and drop the index if already created) — no data change.
2. The `attempts`/`lastAttemptAt` behaviour change is backward compatible — columns already exist; only the written values become accurate going forward. No data migration, no rollback coupling.
3. Regenerate the `sap-event-log` module (`catalyst generate`) for the description + index changes; review the diff.

## Open Questions

- **Composite index?** Ship single-column `status` index now; decide on `(status, connectionId, entityType)` once the panel's query shapes are defined in the second change.
- **Exact `attemptsMade` semantics** — resolved at apply via a focused test (see Risks).
