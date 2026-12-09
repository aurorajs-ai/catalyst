## Context

The `sap-integration` BC syncs SAP S/4HANA master/transactional data into local Aurora replicas through two paths:

1. **EVENT_MESH** (event-driven, the target architecture): CloudEvents pulled from SAP Event Mesh → BullMQ → `SapSyncWorker` resolves projectors and projects the fetched OData record. On exhausted BullMQ retries, the `@OnWorkerEvent('failed')` hook calls `EventLogService.markDeadLettered(eventId)` (flips `SapEventLog.status` to `DEAD_LETTERED`) and `SyncStateService.updateSyncState(_, _, false)` (bumps `failedCount`).
2. **POLLING** (`BusinessPartnerPollingSync`, explicitly TEMPORARY/throwaway until EMIS is wired): a full-scan OData poller. A scan-level `catch` and a per-record `catch` both log the error and (scan-level) bump `failedCount`.

Neither path persists the error **cause**. `SapEventLog` has `status`, `attempts`, `lastAttemptAt` — but no error/reason field. `SyncState` has only aggregate counters. The result is that the dashboard can show "N failed" but never WHAT or WHY, forcing the customer to read logs or call a developer — the opposite of the BC's observability mission (`CONTEXT.md` Purpose).

This is a **Medium** tier change: a new aggregate via Catalyst codegen plus a small amount of hand-written wiring on top of the standard module shape.

Constraints honored:

- The aggregate must follow the sibling YAML conventions (`sap-event-log.aurora.yaml`, `sap-sync-state.aurora.yaml`): `hasOAuth: true`, `hasTenant: false`, `hasAuditing: true`, mandatory `id`/`rowId`/timestamps, `connectionId` as an optional logical label (not a FK), the standard `excludedOperations`.
- HR-CODEGEN-001 (aggregate via YAML + `catalyst generate`), HR-MODULES-001 (service registered by barrel-and-spread, no shadow module).
- The write services follow the established state-service pattern (`EventLogService`, `SyncStateService`): find/create via generated services, **log-and-swallow on failure** because observability infra must never cause a retry or break the caller.

## Goals / Non-Goals

**Goals:**

- Persist every sync failure (both paths) with enough detail for self-service diagnosis: origin, where it broke, which entity, the message, and the failing payload.
- Expose a read-only "Sync Errors" dashboard list, filterable by origin and entity type.
- Keep the existing lifecycle ownership intact: `SapEventLog` still owns the `DEAD_LETTERED` status; `SapSyncState` still owns the counters. `SapSyncError` is the new detail store, linked to `SapEventLog` by `eventId`.

**Non-Goals:**

- Manual dead-letter REPLAY (still deferred — this is visibility only).
- Modifying the `SapEventLog` schema (the reason lives in `SapSyncError`, linked by `eventId`).
- Retention/cleanup policy for old error rows (future; noted as Open Question).
- Alerting/notifications on errors (future).

## Decisions

### D1 — A single unified `SapSyncError` aggregate for BOTH paths (not two stores)

Both EVENT_MESH and POLLING failures land in ONE table, with `source` as the unification key. Rationale: the dashboard wants one "Sync Errors" view, not two; the failure record shape is identical across paths; querying/filtering is simpler over one table. Tagging origin with a `source` enum is cheaper than maintaining two parallel aggregates and two query surfaces.

- *Alternative considered*: extend `SapEventLog` with an `errorMessage` column. Rejected — it only covers the EVENT_MESH path (the poller produces no EventLog row), and it overloads the append-only inbox log with a concern it does not own. A dedicated aggregate keeps `SapEventLog` unchanged (a Non-Goal of this change) and serves both paths.

### D2 — Two ORTHOGONAL axes: `source` (origin) and `stage` (where it broke)

- `source`: `EVENT_MESH | POLLING` — the procedencia/origin (which path produced the failure). This is the unification key from D1.
- `stage`: `FETCH | PROJECT` — WHERE in the pipeline it broke. `FETCH` = could not get the data from SAP (TLS/auth/4xx/429/network). `PROJECT` = could not map/persist it (ACL validation/DB constraint).

These are deliberately kept distinct. *Alternative considered*: collapse the axis into a single `PULL/PUSH` enum. Rejected — `PULL/PUSH` would merely duplicate `source` (it answers the same "which path" question), losing the independent "fetch vs projection" diagnostic signal. Keeping two axes lets the dashboard answer both "which channel is unhealthy" and "is SAP unreachable or is our mapping broken" — different remediations.

**Known limitation — EVENT_MESH path always records `stage=PROJECT`.** `@OnWorkerEvent('failed')` fires at retry exhaustion and only receives the final `Error` object. It does not carry a reliable signal indicating which leg (fetch vs projector) produced the failure: the original per-leg context is not preserved across BullMQ's retry serialization boundary, and tagging the job data across retries is fragile (race-prone and couples the worker's retry path to the error-recording concern). As a result, the EVENT_MESH path records `PROJECT` for all dead-lettered events. The POLLING path classifies correctly (scan-level catch → `FETCH`; per-record catch → `PROJECT`) because the try/catch legs are directly visible at the call site. Precise per-leg classification for EVENT_MESH is deferred until SAP Event Mesh is wired and the full path can be exercised end-to-end; at that point the approach can be revisited with a real failure corpus.

### D3 — Field shape, mirroring the siblings

`id` (id, pk) + `rowId` (bigint, autoIncrement, unique); `source` (enum); `entityType` (varchar, indexed); `entityKey` (varchar, nullable — null for scan-level/FETCH failures with no key); `stage` (enum); `errorMessage` (text — the normalized message); `payload` (json, nullable — the failing record/event, for debug); `eventId` (varchar, nullable — links to `SapEventLog.eventId` when `source=EVENT_MESH`); `connectionId` (varchar, nullable — the logical label, same semantics as the siblings); `occurredAt` (dateTime); audit timestamps. `excludedOperations` matches the siblings (`count`, `createBatch`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement`).

`payload` and `errorMessage` are flagged for `/security-review`: `payload` may carry PII business data (size + exposure), and `errorMessage` must not leak secrets. `SapClient` already normalizes its errors; this is to be verified, not assumed.

### D4 — `SapSyncErrorService.record(...)` thin writer (HR-MODULES-001)

A focused service in `@app/sap-integration/application/services/sap-sync-error.service.ts`, mirroring `SyncStateService`: it injects the generated `SapIntegrationCreateSapSyncErrorService`, builds the row (`uuid()` from `@aurorajs.dev/core-back`, `occurredAt = new Date().toISOString()`), and persists it. Like the sibling state services, **any write failure is caught, logged, and swallowed** — a failure to record the error MUST NOT cause the job to retry or break the caller (observability infra is not load-bearing for the sync). Exported via the existing `@app/sap-integration/application/services` barrel (HR-BARRELS-002) and registered as a provider by barrel-and-spread in the generated `@api/sap-integration/sap-integration.module.ts` (HR-MODULES-001) — no shadow module.

### D5 — Wiring the two paths

- **EVENT_MESH** — in `SapSyncWorker.onWorkerFailed` (the exhausted/dead-letter branch, after the existing `markDeadLettered` + `updateSyncState(false)`): call `record({ source: EVENT_MESH, eventId: event.id, entityType: event.type, stage: PROJECT, errorMessage: error.message, payload: event })`. `stage` is always `PROJECT` for this path (see D2-limitation: `@OnWorkerEvent('failed')` only receives the final Error at exhaustion; no reliable fetch-vs-project signal is available across BullMQ retry serialization). Recording happens only on the exhausted branch, not on transient retries.
- **POLLING** — in `business-partner-polling.sync.ts`: the scan-level `catch` → `record({ source: POLLING, entityType: 'BusinessPartner', stage: FETCH, errorMessage })` (no key — a scan/fetch failure has no single record); the per-record `catch` → `record({ source: POLLING, entityType: 'BusinessPartner', entityKey: <key>, stage: PROJECT, errorMessage, payload: record })`. One `record()` call added per existing catch; the file remains throwaway and its delete-steps in `CONTEXT.md` gain one line (remove the `record()` calls) — the `SapSyncError` store itself is permanent.

### D6 — Read-only dashboard surface (HR-FLOWS-001 COMPLY)

The generated `sap-sync-error` frontend module provides a standard list view (columns `source`, `entityType`, `entityKey`, `stage`, `errorMessage`, `occurredAt`), filterable by `source` and `entityType` through the standard paginate `QueryStatement` (same mechanism the sibling monitoring views use). Wired into the SAP monitoring nav/routes. READ-ONLY: no create/edit/delete UI affordances, no replay action. This is a generated aggregate (list + detail), not a hand-written protocol flow — HR-FLOWS-001 does not apply beyond COMPLY.

### Test strategy and runner

Runner: `pnpm --filter aurora-back test` (Jest), scoped to the file(s) under test (`--testPathPattern` for the service spec). TDD is ACTIVE (Medium tier) for the hand-written logic:

- `SapSyncErrorService.record(...)` — RED→GREEN: a failing spec asserting it calls the generated create service with the mapped row, and a spec asserting it swallows (does not rethrow) a thrown write error. Follow `catalyst-backend-testing` conventions (the decorator-fires-in-TestingModule gotcha; mock the generated create service).
- `SapSyncWorker.onWorkerFailed` wiring — RED→GREEN: spec asserting the exhausted branch calls `record(...)` with `source=EVENT_MESH` and the derived `stage`, called as a public method directly (the `@Processor`/`@Auth` ESM limitation means no `TestingModule` for the worker — test `onWorkerFailed` directly per the existing worker test strategy).
- POLLING wiring — the file is throwaway; covered by a light test or the existing poller smoke (no new dedicated suite required).

The CLI-generated `SapSyncError` files carry the `@aurora-catalyst-generated` header and are NOT TDD'd (HR-CODEGEN-001 — never test artifacts the next `catalyst generate` overwrites).

## Risks / Trade-offs

- **[`payload` persists PII / grows the table]** → `payload` is nullable and stored for debug only; flag size/PII in `/security-review`; retention policy is a documented future Non-Goal. The dashboard list does not render `payload` (detail-only), reducing accidental exposure.
- **[`errorMessage` could leak a secret from an upstream exception]** → `SapClient` already normalizes its errors; `/security-review` must verify the message does not carry credentials/tokens before this ships.
- **[New data surface is not auth-gated]** → the generated query inherits `hasOAuth: true` from the YAML (like the siblings); `/security-review` confirms the `@Auth` gating matches `SapEventLog`/`SapSyncState`.
- **[Recording the error itself fails]** → log-and-swallow (D4); a failed `record()` never causes a retry nor breaks the sync. Worst case: a missing error row (degraded observability), never a stuck job.
- **[Non-atomic / concurrent writes]** → not a concern: `SapSyncError` is append-only create (no find-then-update like `SyncState`), so there is no read-modify-write race.

## Migration Plan

1. Add `blueprint/sap-integration/sap-sync-error.aurora.yaml`; run `catalyst generate` (backend + frontend). This emits the new module including a forward migration creating `sap_integration_sap_sync_error`. Verify the backend build and that the manually-maintained providers in `sap-integration.module.ts` are preserved (reconcile any `.origin`).
2. Add the hand-written `SapSyncErrorService` (TDD), export via barrel, register as a provider in the generated module.
3. Wire `SapSyncWorker` (TDD) and the poller catches.
4. Wire the frontend list + nav/routes + i18n; filters on `source`/`entityType`.
5. `/security-review` (fresh) then `/code-review` (fresh, Medium gate).

Rollback: the change is purely additive (new table, new providers, new UI route). Reverting the providers/UI leaves an empty unused table; dropping the table is a separate down-migration. No existing behaviour changes, so rollback is low-risk.

## Open Questions

- Retention/cleanup policy for old `SapSyncError` rows (volume over time) — deferred as a future Non-Goal; revisit if the table grows unbounded.
- Whether `entityType` for the poller should ever be anything other than the hardcoded `'BusinessPartner'` once more pollers/projectors exist — out of scope while the poller is single-entity and throwaway.
