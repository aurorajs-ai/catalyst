## MODIFIED Requirements

### Requirement: SyncState registra el estado de sincronización por conexión y tipo de entidad

The `sap-integration` bounded context SHALL maintain a `SyncState` entity that records, per combination of SAP connection (`connectionId`) and entity type (`entityType`), these counters: timestamp of the last successful sync (`lastSyncAt`), current lag (difference in seconds between `lastSyncAt` and the present), number of successfully processed units (`processedCount`) and number of failed units, including dead-lettered ones (`failedCount`). On the event path a unit is an event, and `SyncState` MUST be updated in the same job that runs the projection, before the job is marked completed. On the delta pull path a unit is one extraction cycle of a business object, and `entityType` is the business object code: `SyncState` MUST be updated when the cycle ends successfully, and when the cycle exhausts its retries.

#### Scenario: Sync exitoso actualiza lastSyncAt y processedCount

- **WHEN** the worker completes the projection of an event without error
- **THEN** the `SyncState` for the event's `connectionId` + `entityType` sets `lastSyncAt` to the current timestamp and adds 1 to `processedCount`

#### Scenario: Sync fallido (dead-lettered) incrementa failedCount

- **WHEN** a job exhausts all its retries and the event becomes `dead-lettered`
- **THEN** the corresponding `SyncState` adds 1 to `failedCount` without modifying `lastSyncAt` or `processedCount`

#### Scenario: Lag aumenta si no llegan eventos nuevos

- **WHEN** `lastSyncAt` is more than N seconds old and no new event has arrived
- **THEN** the computed lag reflects the time elapsed since `lastSyncAt`, indicating a possible delay or inactivity in the synchronization

#### Scenario: A successful pull cycle updates the business object's SyncState

- **WHEN** an extraction cycle of business object `BusinessPartner` ends successfully
- **THEN** the `SyncState` for that connection and `entityType = 'BusinessPartner'` sets `lastSyncAt` to the current timestamp and adds 1 to `processedCount`
- **AND** `processedCount` counts cycles, not extracted records

#### Scenario: A pull cycle that exhausts its retries increments failedCount

- **WHEN** an extraction cycle of business object `BusinessPartner` fails on its last allowed attempt
- **THEN** the `SyncState` for that connection and `entityType = 'BusinessPartner'` adds 1 to `failedCount` without modifying `lastSyncAt` or `processedCount`

#### Scenario: A pull cycle with zero new records still counts as a successful cycle

- **WHEN** an extraction cycle ends successfully and stored no record
- **THEN** `lastSyncAt` is updated and `processedCount` adds 1
