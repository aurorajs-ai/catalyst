## 1. Gateway: handshake middleware, guarded snapshot, connected-account refresh

Runner: `pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/`

- [x] 1.1 RED — in `production-planning-production-dashboard.gateway.spec.ts`, capture the middleware passed to a mocked `server.use` from `afterInit(server)` and assert: no token → `next` called with an `Error` whose message is `unauthorized`; token failing `verifyAccessToken` → same; valid token (from `handshake.auth.token` and from the `Authorization: Bearer` fallback) → `socket.data.accountId` set and `next()` called with no argument. Replace the existing "disconnects the client" `handleConnection` cases accordingly. Verify the new cases fail.
- [x] 1.2 GREEN — implement `OnGatewayInit.afterInit` registering the namespace middleware (design D5); `handleConnection` reads `socket.data.accountId` and no longer verifies the token; extend the structural `ProductionDashboardSocket` with `data` (no double cast, HR-ACL-001). Verify 1.1 passes.
- [x] 1.3 RED — `handleConnection` resilience: when `getLivePositions` rejects, the handler resolves (does not reject), logs with the account id, calls `client.disconnect(true)` and emits no `positions:initial`. Verify it fails.
- [x] 1.4 GREEN — wrap join + snapshot + emit in try/catch (design D6). Verify 1.3 passes.
- [x] 1.5 RED — replace the `notifyPositionChange` describe with `refreshConnectedAccounts()`: given a mocked `server.adapter.rooms` containing `account:a`, `account:b` and a bare socket-id room, it queries live positions for `a` and `b` only (same filter/relations as the snapshot) and emits `positions:refresh` to each room; no rooms → no query; one account rejecting still refreshes the other and logs that account id. Verify it fails.
- [x] 1.6 GREEN — implement `refreshConnectedAccounts()` over the `account:` rooms of `server.adapter.rooms` (design D1/D2), keeping the per-account try/catch; remove `notifyPositionChange`; extend `ProductionDashboardServer` with `adapter.rooms`; update the class JSDoc. Verify 1.5 passes.

## 2. Live-push subscriber: full trigger set

Runner: `pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/`

- [x] 2.1 RED — rewrite `production-planning-position-live-push.subscriber.spec.ts`: each of the seven topics (`productionOrderPosition.created/.updated/.deleted`, `accountProductionOrderPosition.created/.deleted`, `productionOrderHeader.updated/.deleted`) calls `gateway.refreshConnectedAccounts()` exactly once, whatever the payload shape (entity, bare id, array, empty); a rejection of `refreshConnectedAccounts` propagates out of the handler; the subscriber performs no position/account query. Assert the `@OnEvent` topic metadata per handler so a wrong topic string fails the test. Verify it fails.
- [x] 2.2 GREEN — implement one `@OnEvent` handler per topic delegating to `refreshConnectedAccounts()`; drop payload normalization and the `ProductionPlanningGetProductionOrderPositionsService` dependency (design D1). Verify 2.1 passes and the backend type-check is clean for the touched files.

## 3. Provision emits the header update event

Runner: `pnpm --filter aurora-back test src/@app/production-planning/production-order-header/application/provision/`

- [x] 3.1 RED — in the provision handler spec, assert that a successful provision emits `productionPlanning.productionOrderHeader.updated` with `{ payload: <headerId>, meta: { timestamp } }` AFTER `updateByIdService.main`, and that a rejected guard (not found / not `PENDING`) emits nothing. Verify it fails.
- [x] 3.2 GREEN — inject `EventEmitter2` and decorate `main` with `@EmitEvent('productionPlanning.productionOrderHeader.updated', { returnInputPayload: true })` (design D3), editing the generated handler in place. Verify 3.1 passes.

## 4. Emit ordering after the header cascade

- [x] 4.1 RED — close: in the close-position handler spec, assert with `invocationCallOrder` that the header `DONE` update precedes `productionPlanning.productionOrderPosition.updated`; with active siblings, exactly one emit after the sibling query and no header update; header update rejecting → emit still called once and the error propagates. Runner: `pnpm --filter aurora-back test src/@app/production-planning/production-order-position/application/close/`. Verify it fails.
- [x] 4.2 GREEN — close: wrap steps 4-5 (sibling query + header update, including the early return) in `try { } finally { emit }` (design D4). Verify 4.1 passes.
- [x] 4.3 RED — finish-production: same ordering + failure assertions for the header accumulation/cascade update. Runner: `pnpm --filter aurora-back test src/@app/production-planning/production-order-position-event/application/finish-production/`. Verify it fails.
- [x] 4.4 GREEN — finish-production: move the emit into a `finally` around step 7. Verify 4.3 passes.
- [x] 4.5 RED — delete-event: header `PENDING` revert precedes the emit; siblings still active → one emit, no header update; remaining events → no emit (unchanged); header update rejecting → emit still called and the error propagates. Runner: `pnpm --filter aurora-back test src/@app/production-planning/production-order-position-event/application/delete/`. Verify it fails.
- [x] 4.6 GREEN — delete-event: wrap steps 5-7 (including the early return) in `try { } finally { emit }`. Verify 4.5 passes.

## 5. Frontend socket client: token per attempt and recovery

Runner: `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/production-dashboard/**/*.spec.ts --watch=false`

- [x] 5.1 RED — in `production-dashboard-socket.service.spec.ts` (with `io` mocked): `auth` is a function; invoking it twice after changing the `TokenStore` token yields the current token each time. Verify it fails.
- [x] 5.2 GREEN — pass `auth: (cb) => cb({ token })` reading `TokenStore.accessToken()` and recording `identityGeneration()` for the attempt (design D7). Verify 5.1 passes.
- [x] 5.3 RED — recovery: `connect_error` `unauthorized` calls `SessionRecoveryCoordinatorService.recoverForOperation` once with the attempt's generation; `'retry'` → `socket.connect()` called; `'terminate'` → socket disconnected and no further `connect()`; a second `unauthorized` after a `'retry'` → no second coordinator call and the socket stops; a successful `connect` between them resets the guard; a non-`unauthorized` `connect_error` → coordinator not called. Verify it fails.
- [x] 5.4 GREEN — implement the `connect_error` handling and loop guard, importing `TokenStore` and `SessionRecoveryCoordinatorService` from `@aurora` (HR-BARRELS-004); update the service JSDoc. Verify 5.3 passes.

## 6. Documentation

- [x] 6.1 Update the "Realtime — gateway `production-dashboard`" section of `blueprint/production-planning/CONTEXT.md` to the present state: handshake rejected in a namespace middleware with `unauthorized`, refresh of every connected account on the listed trigger events, client recovery through the session-recovery coordinator. Verify the section no longer mentions `notifyPositionChange(accountIds)`.

## 7. Spec conformity (fresh context, read-only verifier)

- [x] 7.1 SPEC CONFORMITY — a fresh-context verifier that is NOT the implementer, read-only (Read/Grep/Glob plus Bash for the scoped test commands above), walks every requirement and scenario in `specs/production-planning-realtime-dashboard/spec.md` of this change and classifies each as implemented, partial or missing, citing file:line and the covering test. Checked boxes in this file are not evidence. Any partial or missing item returns to its implementation group before 8.1.

## 8. Security review

- [x] 8.1 Run `/security-review` over the change's diff in fresh context (not the implementer): the diff changes socket handshake authentication and client token/session handling. Fix confirmed findings and re-run the affected scoped tests before 9.1.

## 9. Verification

- [x] 9.1 Run all scoped suites and confirm they pass: `pnpm --filter aurora-back test src/@api/production-planning/production-dashboard/`, `pnpm --filter aurora-back test src/@app/production-planning/production-order-header/application/provision/ src/@app/production-planning/production-order-position/application/close/ src/@app/production-planning/production-order-position-event/application/`, and the frontend command from group 5; plus the backend and frontend type-checks (`tsc --noEmit`) for the touched projects.
- [x] 9.2 Manual browser check with the dev stack: open the production dashboard as an operator in one tab and the planner in another; assign that operator to an active position and see it appear on the dashboard without reload; unassign it and see it disappear; provision a header with positions assigned to the operator and see them appear; then, with an expired access token (e.g. shortened lifetime or edited stored token), restart the backend and confirm the dashboard reconnects after recovery and keeps receiving refreshes.
- [x] 9.3 FINAL verification in fresh context, not by the implementer: `judgment-day` with two blind judges (the change touches an authentication boundary); the orchestrator verifies every severe finding against the code, fixes, and runs one scoped re-judge. Each new test is judged on whether it would fail if the logic it covers were broken.
