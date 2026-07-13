/**
 * Hand-maintained — gap-finder `judgment` protocol-flow (V5 "Decisiones y watchlist",
 * add-gap-finder-decisions-watchlist, design D2-D6). Composite `RecordDecisionHandler` dispatches
 * by `outcome` to the discard/wait/enter sub-handlers; `ClosePositionHandler` and
 * `SurveillanceSnapshotHandler` round out the flow. Never reimplements the generated
 * decision/watchlist-item/position/position-event CRUD — delegates to it with a threaded
 * transaction (design D2).
 */
export * from './application';
export * from './domain';
