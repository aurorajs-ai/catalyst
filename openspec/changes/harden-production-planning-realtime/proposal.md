## Why

`judgment-day` round 2 on `add-production-planning-bc` (tasks.md item 8.3) approved the BC but
left 4 non-blocking INFO findings in the hand-written realtime/cascade code: the WebSocket
gateway's fan-out has no per-account isolation, one cascade handler emits its live-push signal
before the header transition it depends on, the live-push subscriber's payload-shape handling is
incomplete for one emitter, and the `provision` handler drops the caller's audit trail. None of
these are functional regressions today, but each is a latent bug waiting for its trigger
condition (a flaky account query, a race on the header read, the bulk-create flow, or an
audit report). Closing them now is cheap; leaving them costs a future bug-hunt.

## What Changes

- **Gateway fan-out resilience**: `ProductionPlanningProductionDashboardGateway.notifyPositionChange`
  wraps each account's refresh in its own `try/catch` so one account's `getLivePositions` failure
  no longer aborts the refresh for the remaining accounts in the same batch; the failure is logged
  with the account id.
- **Cascade emit ordering**: `ProductionPlanningCreateProductionOrderPositionEventHandler.main`
  now emits `productionPlanning.productionOrderPosition.updated` AFTER the header's `IN_PROGRESS`
  cascade update (last statement before `return`), so the live-push subscriber's refresh
  re-query can never observe a stale (pre-cascade) header.
- **Live-push payload normalization**: `ProductionPlanningPositionLivePushSubscriber` now handles
  the ARRAY payload shape emitted by the bulk `create-positions` handler
  (`@EmitEvent(..., { returnInputPayload: true })`) in addition to the single-entity and
  bare-id shapes already handled, pushing once per id in the array. The stale comment claiming
  the existing union already covered every emitter is corrected.
- **`provision` audit trail**: `ProductionPlanningProvisionProductionOrderHeaderHandler.main` now
  accepts a `HandlerMeta` and threads it into `updateByIdService.main(...)`; both transports
  (`ProductionPlanningProvisionProductionOrderHeaderController`,
  `...Resolver`) now read `@Timezone()`/`@Auditing()` and forward them, matching the pattern the
  BC's other cascade handlers already use for their primary entity update.

No public API surface, request/response shape, or business rule OUTCOME changes — every fix is
internal hardening of code paths whose observable behavior under normal conditions is unchanged.
This is why no new spec-level capability is introduced; the accompanying delta spec documents the
strengthened resilience/ordering/auditing guarantees as clarified requirements on the existing
`production-planning-realtime-dashboard` behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `production-planning-realtime-dashboard`: clarifies four requirements already implied by
  `add-production-planning-bc`'s D6/D7 decisions (gateway push, live-push subscriber) and by
  BR-PROD-HEADER-008/BR-PROD-HEADER-001 — per-account fan-out resilience, event-emission
  ordering relative to the header cascade, payload-shape coverage in the subscriber, and audit
  trail propagation in `provision`. No prior spec file existed for this capability (the BC was
  delivered without an OpenSpec spec artifact for its realtime slice); this change creates it
  going forward as a modified/introduced capability spec, scoped ONLY to the 4 hardening
  requirements below — it does not attempt to retroactively spec the whole BC.

## Business rules affected

- BR-PROD-HEADER-001 (cascada de IN_PROGRESS al crear el primer evento) — `mantiene`. The event
  ordering fix changes WHEN the live-push signal fires relative to the header write, not the
  cascade's outcome (header still transitions to IN_PROGRESS, `startDate` stamping unchanged).
- BR-PROD-HEADER-008 (provision con `targetStatus` parametrizado por positions DONE históricos) —
  `mantiene`. Threading `handlerMeta` only affects the audit columns (`updatedBy`/timezone
  formatting) stamped by the repository layer; the guard, the DONE-positions query, and the
  `targetStatus` decision are untouched.
- BR-PROD-POSITION-003 (sello de `position.startDate` al crear el primer evento) — `mantiene`.
  Same handler, same cascade; only the emit-vs-header-update order changed.

### Nuevas

None.

## Harness rules applicable

- HR-CODEGEN-001 (paths: `backend/src/@api/**`, `backend/src/@app/**`) — COMPLY. All 4 fixes edit
  hand-written logic inside existing handler/gateway/subscriber files; no `@aurora-catalyst-generated`
  file is hand-edited outside its intended customization point, and the `provision` controller/
  resolver edits follow the same generated-scaffold shape the CLI already produces for cascade
  handlers elsewhere in this BC (`@Timezone()`/`@Auditing()` wiring).
- HR-FLOWS-001 (paths: `backend/src/@api/**`, `backend/src/@app/**`) — COMPLY. No new hand-written
  protocol-flow endpoint is introduced; the gateway and subscriber are the SAME D6/D7 artifacts
  from `add-production-planning-bc`, registered exactly as before.
- HR-BARRELS-001 / HR-BARRELS-002 (paths: `backend/src/@api/**`, `backend/src/@app/**`) — COMPLY.
  No new export is added to any barrel; only method bodies inside already-exported classes change.
- HR-ACL-001 (path: `backend/src/@app/**`) — COMPLY. No `as unknown as` double cast is introduced;
  the subscriber's payload union widens with a plain `{ id: string }[]` alternative, narrowed with
  `Array.isArray`.
- HR-MODES-001 (path: `backend/src/@app/**`) — COMPLY. All edits are Solution-mode bugfixes against
  existing hand-written logic; no generator/template change is implied.

## Impact

- `backend/src/@api/production-planning/production-dashboard/gateways/production-planning-production-dashboard.gateway.ts`
  (+ its `.spec.ts`)
- `backend/src/@api/production-planning/production-dashboard/subscribers/production-planning-position-live-push.subscriber.ts`
  (+ its `.spec.ts`)
- `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.ts`
  (+ its `.spec.ts`)
- `backend/src/@app/production-planning/production-order-header/application/provision/production-planning-provision-production-order-header.handler.ts`
  (+ its `.spec.ts`)
- `backend/src/@api/production-planning/production-order-header/controllers/production-planning-provision-production-order-header.controller.ts`
- `backend/src/@api/production-planning/production-order-header/resolvers/production-planning-provision-production-order-header.resolver.ts`

No dependency, migration, or public API/GraphQL schema change. No frontend impact (the socket
client's observable contract — `positions:initial`/`positions:refresh` payload shape — is
unchanged).
