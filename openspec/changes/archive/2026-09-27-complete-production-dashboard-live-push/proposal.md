## Why

The operator dashboard only refreshes live for part of the changes that alter what an operator
sees. The live-push subscriber listens to `productionOrderPosition.created/.updated` alone and
re-resolves the position's CURRENT accounts, so assigning or unassigning an operator in the
planner (a pivot write), removing an account through the position form, provisioning a header,
deleting a position, or editing/deleting a header never reach the tablets — the operator has to
reload. Three hand-written cascades also push BEFORE their header update, so the refresh can read
a stale header. On the client, the socket carries a token captured once at connect time: after
the access token expires, every reconnection (wifi drop, backend restart) is rejected and the
panel stays dead with no recovery.

## What Changes

- The gateway replaces "refresh the affected accounts" with "refresh every account that has an
  open socket": any trigger event recomputes each connected account's live positions and emits
  `positions:refresh` to its room, one account's failure never aborting the others.
  `notifyPositionChange(accountIds)` is replaced by a parameterless refresh of connected accounts.
- The live-push subscriber triggers that refresh on the full set of domain events that can change
  a dashboard: `productionOrderPosition.created/.updated/.deleted`,
  `accountProductionOrderPosition.created/.deleted` (single and bulk), and
  `productionOrderHeader.updated/.deleted`. It no longer inspects payloads or resolves accounts.
- `provision` emits `productionPlanning.productionOrderHeader.updated` after its status
  transition (it emits nothing today).
- `close` (position), `finish-production` and `delete` (position event) emit
  `productionOrderPosition.updated` AFTER their header cascade, in a `finally`, as `create`
  (position event) already does.
- The gateway authenticates the handshake in a Socket.IO namespace middleware and rejects a
  missing or invalid token with a `connect_error` whose message is `unauthorized`; the snapshot
  query on connect is guarded so a failure logs and disconnects that socket instead of rejecting.
- The frontend socket client reads the token from `TokenStore` on every (re)connection attempt and,
  on an `unauthorized` rejection, asks `SessionRecoveryCoordinatorService` to recover: `retry`
  reconnects with the refreshed token, `terminate` stops the socket; one recovery per rejection,
  and a second consecutive rejection after a retry stops without another recovery.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `production-planning-realtime-dashboard`: the targeted live-push requirement and the subscriber
  payload-shape requirement are replaced by a payload-agnostic "refresh every connected account"
  requirement with a wider trigger set; fan-out resilience is restated for the new model; a new
  emit-ordering requirement covers close/finish/delete-event (the create-event one is unchanged);
  new requirements for client recovery after token expiry and for connect resilience when the
  snapshot query fails; the handshake-auth requirement specifies the distinguishable
  `unauthorized` rejection.

## Business rules affected

Consulted `blueprint/production-planning/business-rules/` (header, position, position-event,
equipment). No rule in the catalog governs the live push; the handlers touched implement
cascades whose persisted outcome does not change — only the moment the push event is emitted
relative to the header update. (`BR-PROD-EVENT-002` cited in the task does not exist; the
position-event catalog holds only `BR-PROD-EVENT-001`, which this change does not touch.)

- `BR-PROD-HEADER-001` — mantiene (create-event cascade; its emit ordering is already correct and
  serves as the reference pattern).
- `BR-PROD-HEADER-002` — mantiene (delete-event revert cascade; only the emit moves after it).
- `BR-PROD-POSITION-004` — mantiene (startDate reset on deleting the last event; unchanged).
- `BR-PROD-HEADER-003` — mantiene (finish-production cascade to ON_HOLD; only the emit moves after
  it).
- `BR-PROD-POSITION-005` — mantiene (manual close ON_HOLD → DONE; only the emit moves).
- `BR-PROD-HEADER-005` — mantiene (DONE cascade when the last position closes; unchanged).
- `BR-PROD-HEADER-007` — mantiene (header re-evaluation on position delete; its existing
  `productionOrderPosition.deleted` emit gains a listener).
- `BR-PROD-HEADER-008` — mantiene (provision targetStatus; the handler gains an emit, the outcome
  is unchanged).

### Nuevas

None.

## Harness rules applicable

- `HR-FLOWS-001` — COMPLY: the gateway and subscriber stay in the existing
  `@api/production-planning/production-dashboard/{gateways,subscribers}` Catalyst-shaped flow,
  registered barrel-and-spread; no `<flow>.module.ts` is added.
- `HR-MODULES-001` — COMPLY: no parallel module; the generated handlers (`provision`, `close`,
  `finish-production`, position-event `delete`) are edited in place.
- `HR-CODEGEN-001` — COMPLY: edits to `@aurora-catalyst-generated` handlers are hand edits that
  the `.origin` three-way merge preserves.
- `HR-PORTS-001` — COMPLY: the gateway keeps consuming the RS256 verifier through the
  `HUB_SESSION_MANAGER` port; the domain handlers stay decoupled from the gateway through domain
  events.
- `HR-BARRELS-004` — COMPLY: the frontend imports `TokenStore` and
  `SessionRecoveryCoordinatorService` through the `@aurora` barrel; the gateway keeps its
  `authentication/domain/ports` sub-barrel import.
- `HR-BARRELS-002` — COMPLY: no `@bridges` barrel is touched.
- `HR-PERSISTENCE-001` — COMPLY: no persistence delta is computed or changed.
- `HR-ACL-001` — COMPLY: no `as unknown as` cast; the gateway keeps its structural Socket.IO
  interfaces, extended with the fields it now reads.

## Impact

- Backend `@api/production-planning/production-dashboard/`: gateway (namespace middleware,
  connected-account refresh, guarded snapshot) and live-push subscriber (new trigger set), plus
  their specs.
- Backend `@app/production-planning/`: `production-order-header/application/provision`,
  `production-order-position/application/close`,
  `production-order-position-event/application/{finish-production,delete}` handlers and specs.
- Frontend `production-planning/production-dashboard/data-access/production-dashboard-socket.service.ts`
  and its spec; consumes `SessionRecoveryCoordinatorService` and `TokenStore` from `@aurora`.
- Wire contract: the socket event names (`positions:initial`, `positions:refresh`) and payloads
  are unchanged; a rejected handshake now surfaces as `connect_error` (`unauthorized`) instead of
  a server-side disconnect after connect.
- Load: each trigger event runs one live-positions query per CONNECTED account (today: one per
  account assigned to the changed position, connected or not).
- Security surface: handshake authentication and client token/session handling change.
- Docs: `blueprint/production-planning/CONTEXT.md` realtime section.
