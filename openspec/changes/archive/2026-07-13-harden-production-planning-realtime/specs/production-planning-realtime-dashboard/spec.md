## ADDED Requirements

### Requirement: Per-account fan-out resilience
`ProductionPlanningProductionDashboardGateway.notifyPositionChange` SHALL isolate each account's
refresh: a failure resolving one account's live positions MUST NOT prevent the remaining accounts
in the same call from being refreshed, and the failure MUST be logged with the affected account id.

#### Scenario: One account's live-positions query rejects
- **WHEN** `notifyPositionChange` is called with multiple account ids and one account's
  `getLivePositions` call rejects
- **THEN** every OTHER account still receives its `positions:refresh` emission, and the rejected
  account's failure is logged with its account id

### Requirement: Cascade emit ordering in the create-event handler
`ProductionPlanningCreateProductionOrderPositionEventHandler.main` SHALL emit
`productionPlanning.productionOrderPosition.updated` only AFTER the related header's `IN_PROGRESS`
cascade update completes (BR-PROD-HEADER-001), so that the live-push subscriber's refresh
re-query never observes a stale (pre-cascade) header.

#### Scenario: First event on a position
- **WHEN** the first event is created on a position (BR-PROD-POSITION-003 startDate stamp applies)
- **THEN** the header's `IN_PROGRESS` update completes strictly before
  `productionPlanning.productionOrderPosition.updated` is emitted

### Requirement: Live-push subscriber payload-shape coverage
`ProductionPlanningPositionLivePushSubscriber` SHALL normalize every payload shape emitted on the
`productionPlanning.productionOrderPosition.{created,updated}` topics — the full formatted entity,
the bare position id (hand-written cascade flows), and the ARRAY of create-input objects emitted
by the bulk `create-positions` handler (`@EmitEvent(..., { returnInputPayload: true })`) — into one
push per affected position id. A rejection from `ProductionPlanningProductionDashboardGateway.notifyPositionChange`
MUST propagate out of the subscriber's `@OnEvent` handler rather than being floated.

#### Scenario: Bulk create-positions emits an array payload
- **WHEN** the bulk `create-positions` handler emits `productionPlanning.productionOrderPosition.created`
  with an ARRAY payload of created-position input objects
- **THEN** the subscriber resolves accounts and pushes `positions:refresh` once per position id in
  the array

#### Scenario: Gateway push rejects
- **WHEN** `ProductionPlanningProductionDashboardGateway.notifyPositionChange` rejects for a
  resolved position
- **THEN** the subscriber's `@OnEvent` handler promise rejects with the same error (not floated)

### Requirement: Audit trail propagation in `provision`
`ProductionPlanningProvisionProductionOrderHeaderHandler.main` SHALL accept the caller's
`HandlerMeta` (timezone + auditing) and thread it into `updateByIdService.main(...)` for the
header status transition (BR-PROD-HEADER-008), matching the pattern the bounded context's other
cascade handlers use for their primary entity update. Both transports (REST controller, GraphQL
resolver) SHALL read `@Timezone()`/`@Auditing()` and forward them to the handler.

#### Scenario: Provisioning a header via either transport
- **WHEN** a caller provisions a PENDING header through the REST controller or the GraphQL
  resolver, supplying a timezone and auditing context
- **THEN** `updateByIdService.main` receives that `HandlerMeta` as its third argument, so the
  persisted header carries the caller's `updatedBy`/timezone-formatted audit trail
