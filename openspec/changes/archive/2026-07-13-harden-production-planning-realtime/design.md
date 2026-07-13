## Context

`add-production-planning-bc` shipped the `production-dashboard` WebSocket gateway (D6) and its
live-push subscriber (D7). `judgment-day` round 2 approved the BC but flagged 4 non-blocking INFO
findings in that hand-written realtime/cascade code (see `openspec/changes/add-production-planning-bc/tasks.md`
item 8.3). This is a small, behavior-preserving hardening change — no new architecture, no new
external dependency, no data model change. A design doc is included only because the change
touches 4 distinct files across 2 different mechanisms (gateway fan-out, event emission order,
event-payload normalization, transport→handler meta threading) and each fix's rationale benefits
from being recorded once instead of scattered across 4 tasks.

## Goals / Non-Goals

**Goals:**
- Per-account isolation in the gateway's refresh fan-out (one account's failure must not starve
  the others in the same batch).
- Deterministic emit-after-cascade ordering in the create-event handler, so a live-push refresh
  triggered by the manual emit always observes the POST-cascade header.
- Full payload-shape coverage in the live-push subscriber (single entity, bare id, AND the bulk
  create-positions array), with the round-2-suggested test that a rejected `notifyPositionChange`
  propagates instead of being floated.
- Audit-trail parity: `provision` stamps `updatedBy`/timezone like the BC's other cascade handlers
  that thread `HandlerMeta` into their primary entity update.

**Non-Goals:**
- No change to the `positions:initial`/`positions:refresh` wire payload shape (still the full
  live-positions array).
- No change to any guard, status transition, or business-rule OUTCOME (BR-PROD-HEADER-001,
  BR-PROD-HEADER-008, BR-PROD-POSITION-003 are referenced, not modified).
- No retroactive OpenSpec spec for the whole `add-production-planning-bc` surface — the
  accompanying spec delta is scoped strictly to the 4 hardening requirements below.

## Decisions

1. **Per-account `try/catch` inside the fan-out loop, not `Promise.allSettled`.** The legacy
   implementation (referenced by the task brief) used exactly this per-account try/catch; keeping
   sequential iteration with a scoped catch preserves that shape and keeps the diff minimal versus
   introducing parallel settlement semantics that were never part of the original design. Test
   strategy: `backend/src/@api/production-planning/production-dashboard/gateways/production-planning-production-dashboard.gateway.spec.ts`,
   runner `pnpm --filter aurora-back test -- production-planning-production-dashboard.gateway.spec.ts`
   — TDD: one account's `getLivePositions` rejects, assert the other account still gets `positions:refresh`
   and the failure is logged with the account id.

2. **Move the manual emit to the LAST statement before `return`, after the header update.**
   Alternative considered: keep the emit where it was and have the subscriber re-fetch with a
   retry/delay — rejected as needless complexity; the header write already completes before the
   handler returns, so simply re-ordering two already-sequential `await`s removes the race with zero
   added moving parts. References BR-PROD-HEADER-001 (cascade untouched) and D7 (live-push
   contract untouched). Test: assert `updateHeaderByIdService.main` mock's `invocationCallOrder`
   precedes `eventEmitter.emit`'s, in
   `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.spec.ts`.

3. **Subscriber normalizes 3 payload shapes via a single `extractPositionIds` helper, one push per
   id.** Alternative considered: special-case the bulk emitter with its own `@OnEvent` handler —
   rejected because both bulk and single-entity flows emit on the SAME topic
   (`productionPlanning.productionOrderPosition.created`), so a second handler would double-push
   for the non-bulk case. The helper narrows with `Array.isArray`, not a double cast (HR-ACL-001
   COMPLY). Test: array payload → `getPositionsService.main` called once per id, `notifyPositionChange`
   called once per resolved account set; a second test makes `notifyPositionChange` reject and
   asserts the subscriber's `onPositionUpdated` promise rejects too (not floated).

4. **`provision` threads `HandlerMeta` the same way `finish-production` threads it into its own
   primary update** (`updateEventByIdService.main(..., handlerMeta)`), while cascade updates to
   OTHER entities in the same flow keep `undefined` — matching the existing convention in this BC
   where only the entity the operation is directly named after receives the caller's meta. For
   `provision`, the header IS that primary entity, so `updateByIdService.main({...}, undefined,
   handlerMeta)` is the correct target, not a cascade call. Test: pass a real `handlerMeta` into
   `handler.main(id, handlerMeta)` and assert it reaches `updateByIdService.main`'s third argument.

## Risks / Trade-offs

- [Sequential per-account fan-out is still O(n) round-trips to `getLivePositions`, one error no
  longer aborts the batch but a slow account still delays the accounts after it in the loop] →
  Accepted: this was already the shape before the fix; only the failure-isolation behavior changes,
  not the fan-out's concurrency model. Out of scope for this hardening change.
- [Threading `HandlerMeta` into `provision` changes the internal handler signature (now
  `main(id, handlerMeta?)`)] → Backward compatible: `handlerMeta` is optional and both call sites
  (controller, resolver) are updated in the same change; no other caller exists.
