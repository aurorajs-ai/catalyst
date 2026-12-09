## Why

The `sap-integration` BC ships a full `SapConnection` aggregate (DB table, generated
backend CRUD, generated frontend module) to model a SAP system connection. But the
connection configuration already lives entirely in env/SOPS (`SAP_CONNECTION_*`), and the
only deployment foreseen short and medium term is a **single** SAP system; a second one is
very unlikely. A persisted, queryable aggregate to represent one connection whose config is
not even stored in the row is over-engineering: dead weight in the schema, the API, the UI,
and the runtime (a per-tick DB lookup just to resolve "the active connection"). This change
removes the aggregate and keeps `connectionId` only as a lightweight, optional label.

## What Changes

- **BREAKING** Remove the `SapConnection` aggregate: delete
  `blueprint/sap-integration/sap-connection.aurora.yaml` and regenerate so its generated
  backend (`@app/sap-integration/sap-connection`, `@api/sap-integration/sap-connection`) and
  the `sap-connection` frontend module disappear. Stale generated dirs that the regen does
  not prune are removed by hand.
- Change `connectionId` from a `relationship` (one-to-one → `SapIntegrationSapConnection`)
  to a plain **nullable scalar** (`varchar`, a logical label — not a FK id) in
  `sap-event-log.aurora.yaml` and `sap-sync-state.aurora.yaml`, then regenerate. The
  conceptual `(connectionId, entityType)` key for `SapSyncState` survives over the scalar
  columns; the deferred composite-unique migration note stays (still deferred).
- Source `connectionId` from an **optional** env `SAP_CONNECTION_ID` (a logical label for
  the single SAP system, e.g. `PRD-S4`) read via `ConfigService`, replacing the DB lookup.
  Remove `SapEventMeshConsumer.resolveActiveConnectionId()` and its
  `SapIntegrationFindSapConnectionService` dependency. The existing threading
  (consumer → ingest → BullMQ job → worker → SyncState) is **preserved**, only the source
  changes; the scheduler reads the label once per tick instead of resolving it from the DB.
- `SapMonitoringQueryService` keeps its `connectionId` filter — now filtering the scalar
  column (minimal / no change). The frontend EventLog and SyncState views keep working with
  one fewer related module.
- Update `blueprint/sap-integration/CONTEXT.md`: drop any notion of a DB-stored connection;
  document the optional `SAP_CONNECTION_ID` label env and that connection config is
  env/SOPS only.
- Preserve the hand-written providers in the generated `sap-integration.module.ts`
  (`SapClient`, the public-cloud / on-premise adapters, the `SAP_CONNECTION_PORT` factory,
  `SapIngestHandler`, `SapEventMeshConsumer`, `SapEventMeshScheduler`, `SapSyncWorker`,
  `EventLogService`, `SyncStateService`, `SapMonitoringQueryService`) across the regen.

## Capabilities

### New Capabilities

- `sap-single-connection-label`: defines that the SAP integration targets exactly one SAP
  system, that there is NO persisted connection aggregate (config is env/SOPS only), and
  that `connectionId` is an optional logical label sourced from the `SAP_CONNECTION_ID` env
  var, threaded from the consumer through ingest, the BullMQ job, the worker, and SyncState,
  and used as a monitoring filter.

### Modified Capabilities

<!-- The sap-integration BC has no spec in openspec/specs/; there is no existing requirement
     spec to delta. The behavior is captured as the new capability above. -->

## Business rules affected

None

## Harness rules applicable

- **HR-CODEGEN-001** (`blocking`) — COMPLY. The aggregate removal and the
  `relationship → nullable scalar` change for `connectionId` are expressed in the
  `*.aurora.yaml` files and applied via `catalyst generate`; generated files are edited
  through regen + `.origin` reconciliation, not hand-deleted ad hoc (stale generated dirs
  the regen cannot prune are removed by hand and noted as such).
- **HR-MODULES-001** (`blocking`) — COMPLY. The hand-written providers in the generated
  `@api/sap-integration/sap-integration.module.ts` are re-applied / verified after regen via
  the existing barrel-and-spread + manually-maintained provider list; no shadow module is
  created to escape the regenerated composition root.

## Impact

- **Schema**: `blueprint/sap-integration/sap-connection.aurora.yaml` (deleted);
  `blueprint/sap-integration/sap-event-log.aurora.yaml`,
  `blueprint/sap-integration/sap-sync-state.aurora.yaml` (`connectionId` → nullable scalar).
- **Backend (generated, removed)**: `@app/sap-integration/sap-connection/**`,
  `@api/sap-integration/sap-connection/**` and their barrels / module wiring.
- **Backend (hand-written, changed)**:
  `@app/sap-integration/application/consumers/sap-event-mesh.consumer.ts` (remove
  `resolveActiveConnectionId` + `findConnectionService` dep, read `SAP_CONNECTION_ID`),
  `application/consumers/sap-event-mesh.scheduler.ts` (read label once per tick),
  `@api/sap-integration/sap-integration.module.ts` (preserve providers, drop sap-connection
  barrels). `sap-ingest-handler.ts`, `workers/sap-sync-worker.ts`,
  `application/services/sync-state.service.ts` keep threading `connectionId` unchanged in
  shape (already `string | null`). `application/services/sap-monitoring-query.service.ts`
  filter unchanged in shape.
- **Frontend (generated, removed)**: the `sap-connection` module (list + detail + nav).
- **Docs**: `blueprint/sap-integration/CONTEXT.md`.
- **Config**: new optional env `SAP_CONNECTION_ID` (non-secret label).
- **Tests**: specs that referenced `SapConnection` / `resolveActiveConnectionId` updated
  (consumer, scheduler, ingest, worker, sync-state).
- **Security surface**: untouched. `SAP_CONNECTION_ID` is a non-secret label, no new
  credential, no auth/secret wiring — the surface-based `/security-review` gate does NOT
  fire.
