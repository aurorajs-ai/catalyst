## ADDED Requirements

### Requirement: Event edit refreshes the position after commit
A successful event edit (`updateById` of `production-order-position-event`) SHALL emit `productionPlanning.productionOrderPosition.updated` with the event's position id strictly AFTER its transaction commits, so the operator dashboard re-reads accumulators that already include the edit. A rejected edit (validation error or rolled-back transaction) SHALL emit no position refresh.

#### Scenario: A committed edit triggers the position refresh
- **WHEN** a `DONE` event is edited and its transaction commits
- **THEN** `productionPlanning.productionOrderPosition.updated` is emitted once with the event's position id, after the commit

#### Scenario: A rejected edit emits nothing
- **WHEN** an event edit is rejected with 400 or its transaction rolls back
- **THEN** `productionPlanning.productionOrderPosition.updated` is not emitted
