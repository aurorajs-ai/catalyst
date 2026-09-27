## Context

See `proposal.md` (Why) for the symptoms. The current shape, verified in code:

- `ProductionPlanningProductionDashboardGateway`
  (`backend/src/@api/production-planning/production-dashboard/gateways/`) verifies the token inside
  `handleConnection` and calls `client.disconnect(true)` on failure. By then Socket.IO has already
  acknowledged the connection, so the client sees a server-initiated `disconnect`
  (`io server disconnect`), which socket.io-client does NOT auto-reconnect, and which it cannot
  tell apart from any other server disconnect. The snapshot query in `handleConnection` has no
  guard, and there is no process-level `unhandledRejection` handler in `backend/src` or
  `packages/core-back/src`.
- `notifyPositionChange(accountIds)` refreshes the accounts its caller names, with per-account
  try/catch. Its only caller, `ProductionPlanningPositionLivePushSubscriber`, listens to
  `productionOrderPosition.created/.updated`, normalizes three payload shapes into position ids and
  re-queries each position's CURRENT accounts.
- That targeting cannot see an operator who just LOST access: the position update-by-id
  repository reconciles `accountIds` before the event (the removed account is gone when the
  subscriber re-queries), a pivot delete emits `accountProductionOrderPosition.deleted` (no
  listener), a position delete removes the row before its `.deleted` event (no listener).
  Pivot creates, header update/delete and `provision` (no emit at all) are equally invisible.
- `close`, `finish-production` and position-event `delete` emit `productionOrderPosition.updated`
  manually BEFORE their header cascade; position-event `create` already emits in a `finally`
  AFTER it (the reference pattern, with an `invocationCallOrder` test).
- The frontend `ProductionDashboardSocketService` passes `auth: { token }` as a static object.
  socket.io-client 4.8.3 accepts `auth` as a callback evaluated on every engine `open`
  (`socket.js` `onopen`), and on a `CONNECT_ERROR` packet it calls `destroy()` (so `active` becomes
  false and the manager does not retry) before emitting `connect_error` with the server's message.
- `SessionRecoveryCoordinatorService` (`@aurora/modules/authentication`, exported through the
  `@aurora` barrel, app-wide provider) is the single owner of expired credentials:
  `recoverForOperation(stampedGeneration)` returns `'retry' | 'terminate'` and already performs the
  single-flight refresh, sign-out, navigation and user notice. `TokenStore.identityGeneration()`
  is the generation stamp.

## Goals / Non-Goals

**Goals:**

- Every domain change that alters what an operator sees reaches a connected dashboard, including
  the loss of access, without per-event account resolution.
- The refresh never reads a pre-cascade header.
- A dashboard left open past the access-token lifetime recovers on its next reconnection.
- A failing snapshot query cannot escape `handleConnection` as an unhandled rejection.

**Non-Goals** (no incident behind them; YAGNI):

- Socket authorization parity with the HTTP guard chain (loading the account, checking the
  `productionPlanning.productionDashboard.access` permission). The handshake keeps verifying the
  token only.
- Re-verifying the token while a connection stays open (expiry mid-connection). The recovery in
  this change runs at (re)connection time only.
- Multi-instance deployment: Socket.IO adapter for several backend processes, sticky sessions.
  Connected accounts are read from the local namespace.
- The order in which CORS and the handshake middleware are evaluated.
- Staleness of the component's `selectedBatch` against a refreshed `positions` array.
- Coalescing bursts of trigger events (see Risks).
- `productionPlanning.accountProductionOrderPosition.updated` as a trigger: the planner only
  creates and deletes pivot rows.

## Decisions

### D1 — Push model: refresh every connected account (D-B)

Any trigger event makes the gateway walk the namespace's `account:<id>` rooms and, for each one,
run `getLivePositions(accountId)` and emit `positions:refresh` to that room, with the existing
per-account try/catch + log. `notifyPositionChange(accountIds)` becomes a parameterless
`refreshConnectedAccounts()`; no caller passes accounts any more.

Trigger set (subscriber, one `@OnEvent` per topic, all delegating to the same method):
`productionOrderPosition.created/.updated/.deleted`,
`accountProductionOrderPosition.created/.deleted` (single and bulk handlers share each topic),
`productionOrderHeader.updated/.deleted`. The subscriber stops reading payloads and drops its
`ProductionPlanningGetProductionOrderPositionsService` dependency. The refresh is awaited so a
rejection propagates out of the `@OnEvent` handler, as the removed payload-shape requirement
demanded.

Why: whether an event affects an operator depends on state that the event often no longer
carries (a removed account, a deleted row). Refreshing everyone who is looking makes the
question disappear: the query result is the truth, and an operator who lost access simply gets
an array without that position. It also covers future events by adding one `@OnEvent` line.

Rejected — complete the targeted model: capture the previous accounts in the position update and
delete handlers (and in the pivot delete) before persisting, resolve accounts per event type,
union old and new. It touches generated handlers across three aggregates, adds a read before
each write, and every new event needs its own resolution logic — fragile, and silently wrong the
next time someone forgets one.

Cost: one live-positions query per CONNECTED account per trigger event. Today it is one per
account assigned to the changed position, connected or not. With a handful of tablets per plant
this is the same order of magnitude.

### D2 — Connected accounts come from the namespace's rooms

The gateway already joins each authenticated socket to `account:<accountId>`. The set of
connected accounts is the set of rooms in the namespace adapter (`server.adapter.rooms`, a
`Map<room, Set<socketId>>`) whose name starts with `account:`; Socket.IO removes a socket from its
rooms on disconnect, so the set is always current. The structural `ProductionDashboardServer`
interface gains the `adapter.rooms` member it now reads (HR-ACL-001: structural typing, no
double cast).

Rejected — `server.fetchSockets()` + `socket.data.accountId`: asynchronous and adapter-aware,
which only pays off with several backend instances (a Non-Goal). Rejected — an in-memory
`Map<accountId, count>` maintained in connect/disconnect handlers: duplicates what the adapter
already tracks and can drift if a disconnect path is missed.

### D3 — Provision emits `productionPlanning.productionOrderHeader.updated`

`provision` is a status update of the header, so it reuses the topic the header update-by-id
handler already emits; a new topic (`...provisioned`) would need its own listener and would mean
the same thing to every consumer that exists. Implementation: `@EmitEvent(
'productionPlanning.productionOrderHeader.updated', { returnInputPayload: true })` on `main`,
plus `EventEmitter2` injected in the constructor (the decorator reads `this.eventEmitter`). The
payload is the header id (argument 0), the same bare-id convention the hand-written position
flows use; the decorator emits only after `main` resolves, i.e. after the status update
persisted, and emits nothing on a rejected guard. The handler is `@aurora-catalyst-generated`;
the edit is made in place (HR-MODULES-001, HR-CODEGEN-001).

### D4 — Emit after the header cascade in close, finish-production and delete-event (F7)

Same pattern as position-event `create`: the header section is wrapped in `try { ... } finally {
emit }`, so the emit follows the header update on the happy path, still fires when the header
update rejects (the position change already persisted), and the error still propagates. In
`close` and position-event `delete` the `finally` also covers the early `return` taken when
siblings remain active, so exactly one emit happens on every path that updated the position.
Persisted outcomes of BR-PROD-POSITION-005, BR-PROD-HEADER-005, BR-PROD-HEADER-003,
BR-PROD-HEADER-002 and BR-PROD-POSITION-004 do not change — only the moment of the emit.

Under D1 the payload (bare position id) is no longer read by the live push; it is kept because
it is the established shape of the topic.

### D5 — Handshake authentication in a namespace middleware (D-A, server side)

The gateway implements `OnGatewayInit` and registers a middleware on the namespace in
`afterInit(server)`: `server.use((socket, next) => ...)`. The middleware extracts the token
(`handshake.auth.token`, then `Authorization: Bearer`), verifies it through the
`HUB_SESSION_MANAGER` port (HR-PORTS-001), and either stores the account id in
`socket.data.accountId` and calls `next()`, or calls `next(new Error('unauthorized'))`. Socket.IO
4 then sends a `CONNECT_ERROR` packet and the client receives `connect_error` with
`message === 'unauthorized'`; `handleConnection` only ever sees authenticated sockets and reads
`socket.data.accountId`.

Why: this is Socket.IO 4's native "reject during the handshake" mechanism. It is the only path
where the client gets a typed, distinguishable failure, and it happens before the connection is
acknowledged, so no snapshot query runs for a rejected socket.

Rejected — keep verifying in `handleConnection` and emit an `unauthorized` event before
`disconnect(true)`: the connection is already acknowledged, the client has to correlate an
application event with a following `io server disconnect`, and the emit and disconnect can race.

### D6 — Guarded snapshot on connect (F6)

`handleConnection` wraps the join + `getLivePositions` + `positions:initial` sequence in
try/catch; on error it logs with the account id and calls `client.disconnect(true)`. It never
rejects. No process-level `unhandledRejection` handler is added: the problem is fixed where it is
born.

### D7 — Client token and recovery (D-A, client side)

`auth` becomes a callback: on every connection attempt it reads `TokenStore.accessToken()` and
records `TokenStore.identityGeneration()` as the generation of that attempt, then calls
`cb({ token })`. On `connect_error`:

- `message !== 'unauthorized'`: log, do nothing else; the manager keeps reconnecting (unchanged).
- `unauthorized` and no retry pending since the last successful connect: call
  `SessionRecoveryCoordinatorService.recoverForOperation(attemptGeneration)` once.
  `'retry'` → mark "retry pending" and call `socket.connect()` (the callback reads the refreshed
  token). `'terminate'` → stop: disconnect and drop the socket; the coordinator already signed
  out, navigated and notified.
- `unauthorized` while a retry is pending: stop without calling the coordinator again (loop
  guard). The server rejected a token the coordinator just produced; asking again cannot help.
- A successful `connect` clears the "retry pending" flag.

Both services are imported from the `@aurora` barrel (HR-BARRELS-004).

Rejected — reconnect when `TokenStore` changes: an idle tablet issues no HTTP calls, so nothing
ever refreshes the token; the socket would wait for a change that never comes and the panel stays
dead. The coordinator is also the only place allowed to run a refresh grant, so the socket must
go through it rather than refresh on its own.

### D8 — Test strategy

TDD per area, red before green, with scoped runners:

- Backend (Vitest): `pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/`
  for gateway + subscriber; the handler specs under
  `src/@app/production-planning/production-order-header/application/provision/`,
  `src/@app/production-planning/production-order-position/application/close/`,
  `src/@app/production-planning/production-order-position-event/application/finish-production/`
  and `.../production-order-position-event/application/delete/`. Emit ordering is asserted with
  `invocationCallOrder` (header update mock vs `eventEmitter.emit` mock), plus a "header update
  rejects → emit still called and error propagates" case, mirroring the create-event spec. The
  middleware is tested by capturing the function passed to a mocked `server.use` in `afterInit`
  and calling it with fake sockets and a `next` spy.
- Frontend (Vitest via Angular builder):
  `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/production-dashboard/**/*.spec.ts --watch=false`,
  with `socket.io-client`'s `io` mocked to capture the `auth` callback and the registered
  handlers, and a stub coordinator returning `of('retry')` / `of('terminate')`.
- Each test must fail if the logic it covers is broken (e.g. the ordering test fails if the emit
  is moved back above the header update).
- A manual browser check closes the loop the unit tests cannot: real adapter rooms, real
  `CONNECT_ERROR` round trip.

## Risks / Trade-offs

- [Overlapping refresh rounds can finish out of order] Two trigger events close together start
  two rounds; if the earlier round's query resolves after the later one's, an account briefly
  receives the older array. The current targeted model has the same race, and the next trigger
  event heals it. Coalescing is not needed for correctness otherwise: every round queries the
  current state. → Known limitation, no task. If it is ever observed, the remedy is a
  single-flight round with a trailing "dirty" re-run in the gateway.
- [Query volume grows with connected tablets, not with assignments] → Accepted (D1 cost note);
  planner writes are user-paced single-row mutations.
- [Local rooms only] A second backend instance would not see the other's sockets. → Non-Goal;
  revisit together with a Socket.IO adapter if the deployment ever scales out.
- [Recovery surfaces the coordinator's notices on the dashboard] A generation mismatch (identity
  changed while the tablet was offline) shows the "operation not completed" notice and stops the
  socket. → Intended: it is the application-wide behavior for a stale identity.
- [A middleware rejection is not auto-retried by socket.io-client] If the client code does not
  handle `unauthorized`, the panel stops instead of looping. → Covered by D7 and its tests; this
  is the safe failure direction.

## Migration Plan

Backend and frontend deploy together (same monorepo release). A frontend running the old client
against the new backend gets `connect_error` instead of a post-connect disconnect on an invalid
token; both leave the old client dead, so no regression. Rollback is a plain revert; there is no
data or schema change.
