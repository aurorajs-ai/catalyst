## 1. Schema + codegen (HR-CODEGEN-001)

- [x] 1.1 Create `blueprint/sap-integration/sap-sync-error.aurora.yaml` mirroring the sibling aggregates' conventions (`hasOAuth: true`, `hasTenant: false`, `hasAuditing: true`; `front` icons; description in Spanish): fields `id` (id, pk), `rowId` (bigint, autoIncrement, unique), `source` (enum `EVENT_MESH|POLLING`), `entityType` (varchar, index), `entityKey` (varchar, nullable), `stage` (enum `FETCH|PROJECT`), `errorMessage` (text), `payload` (json, nullable), `eventId` (varchar, nullable), `connectionId` (varchar, nullable), `occurredAt` (dateTime), `createdAt`/`updatedAt`/`deletedAt`; `excludedOperations` matching the siblings. Validate index-name lengths (< 63 chars).
- [x] 1.2 Run `catalyst generate` for the backend `sap-sync-error` module; verify the emitted migration creates `sap_integration_sap_sync_error`.
- [x] 1.3 Run `catalyst generate` for the frontend `sap-sync-error` module.
- [x] 1.4 Reconcile any `.origin` files in `@api/sap-integration/sap-integration.module.ts` and confirm the manually-maintained providers (adapters, `SapClient`, ingestion flow, worker, state services, monitoring query, polling sync) are preserved after regen.
- [x] 1.5 Verify backend build (`pnpm --filter aurora-back build`) and frontend build (`pnpm --filter aurora-front build`).

## 2. SapSyncErrorService writer (TDD — HR-MODULES-001)

- [x] 2.1 [TEST] Write the FAILING spec `@app/sap-integration/application/services/sap-sync-error.service.spec.ts`: asserts `record(...)` calls the generated `SapIntegrationCreateSapSyncErrorService` with the mapped row (`uuid()` id, `occurredAt` set, fields from the args); asserts a thrown write error is logged and SWALLOWED (not rethrown). Runner: `pnpm --filter aurora-back test --testPathPattern sap-sync-error.service`. See `catalyst-backend-testing` (mock the generated create service; decorator-fires-in-TestingModule gotcha). See it fail.
- [x] 2.2 [IMPL] Implement `@app/sap-integration/application/services/sap-sync-error.service.ts` mirroring `SyncStateService` (inject the generated create service; build row; try/catch log-and-swallow). Make 2.1 green.
- [x] 2.3 Export `SapSyncErrorService` from the `@app/sap-integration/application/services` barrel (HR-BARRELS-002) and register it as a provider in the generated `@api/sap-integration/sap-integration.module.ts` by barrel-and-spread (HR-MODULES-001) — no shadow module. (Optional) add an `@rule`-style JSDoc cross-link if a relevant rule is later promoted; no BR exists for this BC today.

## 3. Wire EVENT_MESH path (TDD)

- [x] 3.1 [TEST] Extend `sap-sync-worker.spec.ts`: FAILING spec asserting `onWorkerFailed` on the EXHAUSTED branch calls `record({ source: EVENT_MESH, eventId, entityType, stage, errorMessage, payload })` with the `stage` derived from where the error came from; and a spec asserting the TRANSIENT (not-exhausted) branch records nothing. Call `onWorkerFailed` directly (no `TestingModule` — `@Processor` ESM limit). See it fail.
- [x] 3.2 [IMPL] Inject `SapSyncErrorService` into `SapSyncWorker`; in the exhausted branch of `onWorkerFailed`, after `markDeadLettered` + `updateSyncState(false)`, call `record(...)` deriving `stage` (FETCH vs PROJECT). Make 3.1 green.

## 4. Wire POLLING path (throwaway file)

- [x] 4.1 [IMPL] In `business-partner-polling.sync.ts`: inject `SapSyncErrorService`; scan-level catch → `record({ source: POLLING, entityType: 'BusinessPartner', stage: FETCH, errorMessage })` (no key); per-record catch → `record({ source: POLLING, entityType: 'BusinessPartner', entityKey: <key>, stage: PROJECT, errorMessage, payload: record })`. One `record()` per existing catch. (Light test or covered by existing poller smoke — throwaway file.)
- [x] 4.2 Add the matching delete-step line to the polling subsection in `CONTEXT.md` (remove the `record()` calls when EMIS is wired).

## 5. Frontend Sync Errors view (HR-FLOWS-001 COMPLY — generated, read-only)

- [x] 5.1 Configure the generated `sap-sync-error` list with columns `source`, `entityType`, `entityKey`, `stage`, `errorMessage`, `occurredAt`; enable filtering by `source` and `entityType` via the standard paginate `QueryStatement`. Keep it READ-ONLY (no create/edit/delete/replay affordances).
- [x] 5.2 Wire the view into the SAP monitoring navigation and routes; add i18n keys (including `NoSapSyncErrorsFound`).

## 6. Docs

- [x] 6.1 Update `blueprint/sap-integration/CONTEXT.md`: add the `sap-sync-error` module row to the Modules table and document the SyncErrors dashboard surface + the two-axes (`source`/`stage`) rationale.

## 7. Quality gates (FRESH context — not the implementer)

- [x] 7.1 `/security-review` over the change diff in FRESH context — new data-exposing query surface: confirm the new query is `@Auth`-gated like the siblings; assess PII/size of the persisted `payload` (and that the list view does not render it); verify `errorMessage` does not leak secrets (`SapClient` error normalization). Fix confirmed findings before 7.2. — VERDICT CLEAN (authz gated, payload not in list, errorMessage normalized; PII retention = non-blocking future hardening, earmarked in YAML).
- [x] 7.2 `/code-review` (Medium gate) in FRESH context over the hand-written diff (`SapSyncErrorService`, worker + poller wiring): judge TEST QUALITY (would each new test fail if the logic broke?) as well as correctness. Fix confirmed findings. — Findings FIXED: truncation test added, duplicate resolver spread removed, `as never` dropped, EVENT_MESH `stage=PROJECT` limitation reconciled in spec+design. Deferred (suggestion): codegen `/new`+`/edit` routes on the read-only view (mirrors siblings, @Auth-gated).
