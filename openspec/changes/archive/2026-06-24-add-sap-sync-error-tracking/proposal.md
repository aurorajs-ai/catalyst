## Why

When a SAP integration sync fails, the customer cannot see WHAT failed or WHY without reading server logs or involving a developer. Today neither failure path persists the error cause: the EVENT_MESH path records `SapEventLog.status=DEAD_LETTERED` but has NO field for the error message; the POLLING path only logs failures and bumps a `SapSyncState.failedCount` counter. This blinds the dashboard and contradicts the BC's stated observability mission. This change gives the customer self-service visibility into integration failures on the dashboard.

## What Changes

- New aggregate `SapSyncError` (`blueprint/sap-integration/sap-sync-error.aurora.yaml`) — a unified, persistent failure store for BOTH integration paths (EVENT_MESH and POLLING), tagged by origin. Generated end-to-end via `catalyst generate` (backend + frontend).
- New thin writer service `SapSyncErrorService.record(...)` in `@app/sap-integration/application/services/`, mirroring `SyncStateService`/`EventLogService` (find/create via the generated create service; log-and-swallow on write failure so observability never breaks the caller).
- Wire the EVENT_MESH path: `SapSyncWorker`'s `@OnWorkerEvent('failed')` dead-letter hook records a `SapSyncError` (with `source=EVENT_MESH`, `stage`, `eventId`, `errorMessage`, `payload`) alongside the existing `markDeadLettered`. `SapEventLog` keeps owning the lifecycle status; `SapSyncError` carries the detail.
- Wire the POLLING path: `business-partner-polling.sync.ts` scan-level catch records `source=POLLING, stage=FETCH` (no key); per-record catch records `source=POLLING, stage=PROJECT` (with `entityKey` + `payload`). One `record()` call per existing catch; the throwaway poller just gains visibility.
- New read-only "Sync Errors" dashboard view (generated `sap-sync-error` frontend module): a list with columns `source`, `entityType`, `entityKey`, `stage`, `errorMessage`, `occurredAt`, filterable by `source` and `entityType` via the standard paginate `QueryStatement`. Wired into nav/routes.
- Update `blueprint/sap-integration/CONTEXT.md` (new module row + the SyncErrors dashboard surface).

This change is ADDITIVE: it does NOT modify the `SapEventLog` schema. Non-Goals: manual dead-letter REPLAY (visibility only), retention/cleanup of old error rows, alerting/notifications.

## Capabilities

### New Capabilities

- `sap-sync-error-tracking`: persistence and read-only dashboard visibility of SAP integration sync failures across both paths (EVENT_MESH dead-letter and POLLING scan/per-record), capturing origin (`source`), failure stage (`stage`), the affected entity, the error message, and the failing payload.

### Modified Capabilities

<!-- None: this change introduces a new aggregate and a new query surface; it does not alter the requirements of any existing spec. -->

## Business rules affected

None

## Harness rules applicable

- **HR-CODEGEN-001** — COMPLY. The new `SapSyncError` aggregate is expressed declaratively in `blueprint/sap-integration/sap-sync-error.aurora.yaml` and produced via `catalyst generate` (backend + frontend), not hand-written. Generated files (`@aurora-catalyst-generated`) are edited in place where needed; `.origin` reconciles on regen.
- **HR-MODULES-001** — COMPLY. The hand-written `SapSyncErrorService` is registered as a provider by barrel-and-spread inside the generated `@api/sap-integration/sap-integration.module.ts` (alongside `EventLogService` / `SyncStateService`). No shadow module is created.
- **HR-BARRELS-001 / HR-BARRELS-002** — COMPLY. The new service is exported through the existing `@app/sap-integration/application/services` barrel; consumers import from the barrel, not the leaf file.
- **HR-ACL-001** — COMPLY. No `as unknown as` double cast is introduced; the wiring uses generated services and the canonical generated enum types.
- **HR-FLOWS-001** — COMPLY. No hand-written protocol-flow endpoint is added; the new surface is a standard Catalyst-generated aggregate (list + detail), not a custom flow.

## Impact

- **Schema / codegen**: new `blueprint/sap-integration/sap-sync-error.aurora.yaml`; one `catalyst generate` for backend + frontend (new module: models, repositories, handlers, services, resolvers/controllers, migration; Angular list/detail + i18n + nav/routes).
- **Backend (hand-written)**: `@app/sap-integration/application/services/sap-sync-error.service.ts` (+ barrel export); edits to `@app/sap-integration/application/workers/sap-sync-worker.ts` (dead-letter hook) and `@app/sap-integration/application/consumers/business-partner-polling.sync.ts` (two catches); provider line in the generated `@api/sap-integration/sap-integration.module.ts`.
- **Frontend**: generated `sap-sync-error` module wired into the SAP monitoring nav/routes, read-only list with source/entityType filters.
- **Database**: one new table `sap_integration_sap_sync_error` (migration emitted by codegen). No change to existing tables.
- **Docs**: `blueprint/sap-integration/CONTEXT.md`.
- **New data-exposure surface**: a GraphQL/dashboard query over a table that persists `payload` (possibly PII business data) and `errorMessage` — `/security-review` REQUIRED (auth-gating, PII/size of `payload`, no secret leakage in `errorMessage`).
