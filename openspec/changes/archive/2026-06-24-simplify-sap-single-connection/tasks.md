## 1. Schema changes (schema-first, HR-CODEGEN-001)

- [x] 1.1 Delete `blueprint/sap-integration/sap-connection.aurora.yaml`.
- [x] 1.2 In `blueprint/sap-integration/sap-event-log.aurora.yaml`, change `connectionId` from `type: id` + `relationship` (one-to-one → `SapIntegrationSapConnection`, `avoidConstraint`) to a plain **nullable `varchar`** scalar (logical label, no FK, no `relationship`, no `webComponent`); update its `description` to describe a label and drop the `SapConnection` reference. Also remove the `SapConnection` mention from the module `description`.
- [x] 1.3 In `blueprint/sap-integration/sap-sync-state.aurora.yaml`, change `connectionId` to a **nullable `varchar`** scalar; keep `index: index`; update the `description` to a label that still forms the conceptual `(connectionId, entityType)` key, keeping the deferred composite-unique migration note (now over scalar columns); drop the `SapConnection` FK wording.

## 2. Regenerate + prune + preserve providers (HR-CODEGEN-001 / HR-MODULES-001)

- [x] 2.1 Run `catalyst generate` for the `sap-integration` BC (backend + frontend). _(CLI-generated output — no TDD.)_
- [x] 2.2 Hand-prune any stale generated `sap-connection` directories the regen did not remove: `backend/src/@app/sap-integration/sap-connection/**`, `backend/src/@api/sap-integration/sap-connection/**`, and the frontend `sap-connection` module (list + detail + nav). Remove the related-module references from sidebar/navigation and routes.
- [x] 2.3 In `backend/src/@api/sap-integration/sap-integration.module.ts`: drop the now-dead `sap-connection` barrels (`SapIntegrationSapConnectionApiControllers`, `SapIntegrationSapConnectionApiResolvers`) from imports/controllers/providers; verify the MANUALLY MAINTAINED provider block survived the three-way merge (`HttpModule`, `SapQueueModule`, `ScheduleModule` no-`forRoot()`, `SapPublicCloudAdapter`, `SapOnPremiseAdapter`, `sapConnectionPortProvider`, `SapClient`, `SapIngestHandler`, `SapEventMeshConsumer`, `SapEventMeshScheduler`, `SapSyncWorker`, `EventLogService`, `SyncStateService`, `SapMonitoringQueryService`). No shadow module. Reconcile any `.origin`.

## 3. Env-sourced connectionId — consumer & scheduler (TEST → IMPL, hand-written D3)

- [x] 3.1 [TEST] Update `application/consumers/sap-event-mesh.consumer.spec.ts` RED: remove the `SapIntegrationFindSapConnectionService` mock and any `resolveActiveConnectionId` expectation; assert the consumer no longer depends on a connection-find service. Run `pnpm --filter aurora-back test sap-event-mesh.consumer.spec.ts` and see it fail.
- [x] 3.2 [IMPL] In `sap-event-mesh.consumer.ts` remove `resolveActiveConnectionId()` and the `SapIntegrationFindSapConnectionService` constructor dependency (and its import). Make the standalone `pull()` fallback read `connectionId` from config (or accept the scheduler-passed value) instead of the DB resolve. GREEN.
- [x] 3.3 [TEST] Update `application/consumers/sap-event-mesh.scheduler.spec.ts` RED: assert the scheduler reads `SAP_CONNECTION_ID` once per tick from `ConfigService` (label present → threaded value; unset → `null`) and no longer calls `resolveActiveConnectionId`. Run the scheduler spec and see it fail.
- [x] 3.4 [IMPL] In `sap-event-mesh.scheduler.ts` read `SAP_CONNECTION_ID` via `ConfigService` once per `drainQueue()` tick and pass it to `consumer.pull(label)`, preserving the resolve-once-per-tick shape. GREEN.

## 4. Downstream threading & monitoring (verify shape unchanged)

- [x] 4.1 Confirm `application/consumers/sap-ingest-handler.ts`, `application/workers/sap-sync-worker.ts` (`SapSyncJobPayload.connectionId`), and `application/services/sync-state.service.ts` (`updateSyncState`) still accept `string | null` and need NO shape change — only the upstream source flipped. Update their specs only if they referenced `SapConnection` / `resolveActiveConnectionId`; re-run the affected specs (`sap-ingest-handler.spec.ts`, `sap-sync-worker.spec.ts`, SyncState specs).
- [x] 4.2 Verify `application/services/sap-monitoring-query.service.ts` filters `connectionId` against the now-scalar column with no shape change; re-run `sap-monitoring-query.service.spec.ts`. Update assertions only if they assumed an FK/relation.

## 5. Docs

- [x] 5.1 Update `blueprint/sap-integration/CONTEXT.md`: remove the `sap-connection` module row and the "DB-stored connection" notion; document that connection config is env/SOPS only and add the optional `SAP_CONNECTION_ID` logical-label env var (non-secret).

## 6. Verification

- [x] 6.1 Run `pnpm --filter aurora-back build` and the `sap-integration` test suites; confirm green and no dangling imports to the removed `sap-connection` module. — build clean (exit 0); 14 suites / 148 tests green; no dangling `sap-connection` aggregate refs.
- [x] 6.2 `/code-review` (Medium gate) in FRESH context — NOT by the implementer. Judge test quality (would each updated test FAIL if the env-source threading broke?). Fix confirmed findings before archive. _Note: `/security-review` is NOT required — the diff touches no secret surface; `SAP_CONNECTION_ID` is a non-secret label, no new credential or auth/SOPS wiring._ — VERDICT: logic correct, tests lethal, HR COMPLY; 5 removal-residue findings (stale comment, orphaned lock files, dead i18n ×2, fused-word descriptions) all FIXED.
