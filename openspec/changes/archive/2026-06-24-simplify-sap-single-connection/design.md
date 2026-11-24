## Context

The `sap-integration` BC (see `blueprint/sap-integration/CONTEXT.md`) models the SAP S/4
integration pipeline: an append-only `SapEventLog`, a per-channel `SapSyncState`, and a
`SapConnection` aggregate meant to represent "a configured SAP connection". In practice the
actual connection config (base URL, token URL, client id/secret, transport type) lives in
env/SOPS as `SAP_CONNECTION_*` — read at boot by the public-cloud / on-premise adapters and
bound to `SAP_CONNECTION_PORT` by a factory provider. The `SapConnection` table stores a
near-duplicate of that config that nothing authoritative consumes: the runtime only uses it
in `SapEventMeshConsumer.resolveActiveConnectionId()`, which does a `find where active=true`
once per drain tick to stamp `connectionId` onto the EventLog row, the BullMQ job, and
SyncState — purely as a monitoring label.

The deployment reality is a **single** SAP system, with a second one very unlikely. So a
persisted aggregate (DB table + generated backend CRUD + generated frontend module + N+1
prefetch on its listings + a per-tick DB resolve) is over-engineering for what is, at
runtime, one optional string. This change removes the aggregate and keeps `connectionId` as
a lightweight optional label sourced from env.

This is an ADDITIVE/SUBTRACTIVE refactor on the existing BC — Tier **Medium** (a
`catalyst generate` run plus hand-written changes on top of the standard module shape).

## Goals / Non-Goals

**Goals:**

- Remove the `SapConnection` aggregate end to end (schema, generated backend, generated
  frontend) by expressing the removal in YAML and regenerating (HR-CODEGEN-001).
- Turn `connectionId` into a nullable scalar (`varchar`) label on `SapEventLog` and
  `SapSyncState` — drop the FK relationship, keep the column.
- Source `connectionId` from an optional `SAP_CONNECTION_ID` env var instead of a DB lookup,
  preserving the existing threading consumer → ingest → job → worker → SyncState.
- Keep the monitoring filter, the frontend EventLog/SyncState views, and the SAP client /
  auth adapters working unchanged.
- Preserve the hand-written providers in the generated `sap-integration.module.ts`
  (HR-MODULES-001).

**Non-Goals:**

- Changing the SAP client behavior or the public-cloud / on-premise auth adapters.
- The on-prem basic-auth change (tracked separately).
- Reintroducing multi-connection support.
- Landing the deferred composite-unique migration for `(connectionId, entityType)` — it
  stays deferred, now over scalar columns.

## Decisions

### D1 — Delete the `SapConnection` aggregate via schema-first regen (HR-CODEGEN-001)

Delete `blueprint/sap-integration/sap-connection.aurora.yaml` and run `catalyst generate` for
the BC. The generated backend (`@app/sap-integration/sap-connection/**`,
`@api/sap-integration/sap-connection/**`) and the `sap-connection` frontend module are the
output of that YAML; expressing the removal in YAML + regen is the HR-CODEGEN-001-compliant
path, NOT hand-deleting generated files. The generator does not always prune a removed
module's directories; any stale generated `sap-connection` dirs left behind (backend @app/
@api + the frontend module) are removed by hand as a follow-up step, noted explicitly in
tasks so it reads as deliberate, not accidental.

_Alternative considered_: keep the aggregate but mark it inert. Rejected — it leaves the dead
table, the N+1 prefetch on its listings, the UI module, and the per-tick DB resolve, which is
exactly the over-engineering this change removes.

### D2 — `connectionId` becomes a nullable scalar `varchar`, not an FK (HR-CODEGEN-001)

In `sap-event-log.aurora.yaml` and `sap-sync-state.aurora.yaml`, replace the
`type: id` + `relationship` (one-to-one → `SapIntegrationSapConnection`,
`avoidConstraint: true`) block on `connectionId` with a plain nullable `varchar` scalar — a
logical label, not an id FK. On `SapSyncState`, `connectionId` keeps its `index: index`
(still part of the conceptual `(connectionId, entityType)` key). The deferred composite-unique
migration note stays in the `description`, now over scalar columns (no FK dependency). The
field is **not** a `webComponent: grid-select-element` anymore (there is no related module to
select from); it renders as a plain optional text/label in the generated frontend form/columns.

_Alternative considered_: drop `connectionId` entirely. Rejected — the monitoring filter and
SyncState's logical key still want a label to group channels by; keeping the column with
zero FK cost preserves observability while removing the aggregate.

### D3 — Source `connectionId` from optional `SAP_CONNECTION_ID` env (preserve threading)

Remove `SapEventMeshConsumer.resolveActiveConnectionId()` and the
`SapIntegrationFindSapConnectionService` constructor dependency. Instead read
`SAP_CONNECTION_ID` once via `ConfigService` (a logical label for the single SAP system, e.g.
`PRD-S4`). When set, it is stamped onto the EventLog row, the BullMQ job payload, and
SyncState exactly as today; when unset, `connectionId` is `null` (the column is nullable, the
job payload already accepts `string | null`, the monitoring filter already treats it as
optional). The scheduler (`sap-event-mesh.scheduler.ts`) reads the label once per tick
(replacing the per-tick DB `resolveActiveConnectionId()`), keeping the "resolve once per
drain, thread to every message" shape so the worker/SyncState code is untouched in signature.

The downstream pieces (`sap-ingest-handler.ts` `connectionId` param,
`sap-sync-worker.ts` `SapSyncJobPayload.connectionId`, `sync-state.service.ts`
`updateSyncState(connectionId, …)`) already take `string | null` — they need NO shape change,
only the source flips from DB to config. `SapMonitoringQueryService` already filters
`connectionId` with `Operator.eq` against the column — now a scalar — so it is minimal / no
change.

_Alternative considered_: read the env inside the consumer's `pull()` per message. Rejected —
the existing once-per-tick resolution is the right seam; the only change is DB → config.

### D4 — Preserve hand-written providers across regen (HR-MODULES-001)

`@api/sap-integration/sap-integration.module.ts` is `@aurora-catalyst-generated` but carries
a documented "MANUALLY MAINTAINED — re-apply after regen" block: `HttpModule`,
`SapQueueModule`, `ScheduleModule` (no `forRoot()`), the public-cloud / on-premise adapters,
the `SAP_CONNECTION_PORT` factory provider, `SapClient`, `SapIngestHandler`,
`SapEventMeshConsumer`, `SapEventMeshScheduler`, `SapSyncWorker`, `EventLogService`,
`SyncStateService`, `SapMonitoringQueryService`. After regen these must be re-applied/verified
and the now-removed `sap-connection` barrels (`SapIntegrationSapConnectionApiControllers`,
`...ApiResolvers`) dropped from the imports/controllers/providers arrays. No shadow module is
created — the single composition root per BC stays, edited in place; `.origin` reconciles.

### Test strategy and runner

Runner: `pnpm --filter aurora-back test` (scope to the touched specs:
`sap-event-mesh.consumer.spec.ts`, `sap-event-mesh.scheduler.spec.ts`,
`sap-ingest-handler.spec.ts`, `sap-sync-worker.spec.ts`,
`sap-monitoring-query.service.spec.ts`, and the SyncState service specs). TDD is **active**
(Medium tier) for the hand-written changes (D3): for the consumer/scheduler, update the spec
RED first (drop `resolveActiveConnectionId` / `findConnectionService`; assert the env-sourced
label is threaded and that an unset env yields `null`), watch it fail, THEN change the
implementation GREEN. The generated CRUD removed in D1/D2 needs no TDD — it is generator
output (`@aurora-catalyst-generated`), not hand-written logic.

### Verification gate

Medium tier → a single `/code-review` pass in **fresh context** after implementation, judging
test quality (would each new/updated test FAIL if the env-source threading broke?). The
**security gate does NOT fire**: the diff touches no secret surface — `SAP_CONNECTION_ID` is a
non-secret logical label, no new credential, no auth/SOPS wiring. Stated here so apply does not
manufacture a `/security-review`.

## Risks / Trade-offs

- [Existing `SapConnection` rows / FK data are lost on deletion] → Acceptable: the table held
  config duplicated from env that nothing authoritative reads; there is no production data to
  preserve. The `connectionId` values on existing `SapEventLog` / `SapSyncState` rows were
  UUIDs pointing at `SapConnection.id`; after D2 the column is a label `varchar`. A migration
  may null-out or relabel pre-existing UUID values, but as a logical label the stale UUIDs are
  harmless (monitoring filter still groups by them). No rollback data is required.
- [Regen does not prune the removed module's generated dirs] → Mitigation: explicit hand-prune
  step in tasks for `@app/sap-integration/sap-connection`, `@api/sap-integration/sap-connection`,
  and the frontend `sap-connection` module, followed by a build to confirm no dangling imports.
- [Hand-written providers dropped by an over-eager three-way merge] → Mitigation: HR-MODULES-001
  step verifies the manually-maintained provider list survives and the dead `sap-connection`
  barrels are removed; `pnpm --filter aurora-back build` catches any broken wiring.
- [Frontend module referencing the removed `sap-connection`] → Mitigation: regen removes the
  module; verify nav/routes have no dangling reference; a frontend build confirms.

## Migration Plan

1. Edit YAML: delete `sap-connection.aurora.yaml`; change `connectionId` to nullable scalar
   `varchar` in the other two YAMLs (D1, D2).
2. `catalyst generate` for the BC (backend + frontend); hand-prune stale generated
   `sap-connection` dirs; re-apply/verify the manually-maintained providers in
   `sap-integration.module.ts` and drop the dead barrels (D4).
3. Apply the hand-written D3 change (consumer/scheduler env-source, remove
   `resolveActiveConnectionId` + `findConnectionService`) test-first.
4. Update affected specs/tests; update `CONTEXT.md`.
5. DB: a forward migration for the `connectionId` column type change (id/uuid → varchar
   label) is generated/applied per the project's migration flow. Rollback = redeploy the prior
   build; no aggregate data needs restoring (it was env-duplicated config).

## Open Questions

None — the decisions above are settled; the only mechanical follow-up is confirming the
generator's prune behavior for removed modules during apply.
