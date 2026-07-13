# Tasks — harden-production-planning-realtime

> Tier **Medium**: TDD active for all 4 hand-written fixes below. Runner: `pnpm --filter aurora-back test -- <scoped-spec-file>`.

## 1. Gateway fan-out resilience

- [x] 1.1 [TDD] Add a failing test to `production-planning-production-dashboard.gateway.spec.ts`: one account's `getLivePositions` rejects, assert the remaining accounts still receive `positions:refresh` and the failure is logged with the account id
- [x] 1.2 Wrap each account iteration of `notifyPositionChange` in `try/catch`, log the failed account via the gateway's `Logger`, continue with the remaining accounts

## 2. Emit order in the create-event cascade

- [x] 2.1 [TDD] Add a failing test to `production-planning-create-production-order-position-event.handler.spec.ts` asserting `updateHeaderByIdService.main`'s `invocationCallOrder` precedes `eventEmitter.emit`'s
- [x] 2.2 Move the manual `productionPlanning.productionOrderPosition.updated` emit to the last statement before `return`, after the header `IN_PROGRESS` update

## 3. Bulk-create payload normalization in the live-push subscriber

- [x] 3.1 [TDD] Add a failing test to `production-planning-position-live-push.subscriber.spec.ts`: an ARRAY payload (bulk `create-positions`, `returnInputPayload: true`) triggers one push per id
- [x] 3.2 [TDD] Add the round-2 suggested test: `gateway.notifyPositionChange` rejects, assert the subscriber's `@OnEvent` handler promise rejects too (not floated)
- [x] 3.3 Normalize the subscriber's payload union (`{ id }[] | { id } | string`) via `Array.isArray`, push once per id; correct the stale comment claiming the prior union already covered every emitter

## 4. `handlerMeta` threading in `provision`

- [x] 4.1 [TDD] Add a failing test to `production-planning-provision-production-order-header.handler.spec.ts`: a real `handlerMeta` passed into `handler.main(id, handlerMeta)` reaches `updateByIdService.main`'s third argument
- [x] 4.2 [TDD] Add the round-2 suggested test to `production-planning-create-production-order-position-event.handler.spec.ts`: a real `handlerMeta` third argument reaches `createService.main`
- [x] 4.3 Thread `handlerMeta?: HandlerMeta` through `ProductionPlanningProvisionProductionOrderHeaderHandler.main` into `updateByIdService.main(...)`
- [x] 4.4 Wire `@Timezone()`/`@Auditing()` in `ProductionPlanningProvisionProductionOrderHeaderController` and `...Resolver`, forwarding `{ timezone, repositoryOptions: { auditing } }` to the handler

## 5. Verification

- [x] 5.1 Scoped specs green (`pnpm --filter aurora-back test -- <the 4 spec files above>`)
- [x] 5.2 Full `pnpm --filter aurora-back test` green
- [x] 5.3 `pnpm --filter aurora-back build` green
- [x] 5.4 `openspec validate harden-production-planning-realtime --strict` green
- [x] 5.5 `/code-review` in FRESH context (Medium tier gate, not run by the implementer) over the full diff; fix any confirmed findings before archiving — executed 2026-07-13: 5 verified findings, all fixed with TDD: (1) subscriber per-id isolation (one failing re-query no longer silences the remaining bulk ids, logged + continue), (2) bulk fan-out dedup/batching (accountIds union in a Set, ONE `notifyPositionChange` per event instead of one per position), (3) create-event header section wrapped in try/finally with the emit in the finally + `if (!header)` NotFoundException guard (push fires even if the header cascade fails; exception still propagates), (4) `handlerMeta` test fakes properly typed as `HandlerMeta` (no `as never`) in provision + create-event specs, (5) gateway spec fake-server duplication extracted to a `beforeEach` in the `notifyPositionChange` describe. Refuted finding (cascade updates with `handlerMeta` undefined) intentionally NOT touched — out of scope
