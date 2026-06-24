# sap-sync-error-tracking Specification

## Purpose
TBD - created by archiving change add-sap-sync-error-tracking. Update Purpose after archive.
## Requirements
### Requirement: Persist SAP sync failures in a unified store

The system SHALL persist every SAP integration sync failure as a `SapSyncError` record, regardless of which path (EVENT_MESH or POLLING) produced it, capturing its origin, failure stage, affected entity, error message, and the failing payload. The aggregate is produced by Cliter codegen from `cliter/sap-integration/sap-sync-error.aurora.yaml` (HR-CODEGEN-001). It does NOT modify the `SapEventLog` schema.

#### Scenario: A record carries the diagnostic fields

- **WHEN** a `SapSyncError` is recorded
- **THEN** it stores `source` (origin), `stage` (where it broke), `entityType`, `errorMessage` and an `occurredAt` timestamp
- **AND** it stores `entityKey`, `payload`, `eventId` and `connectionId` when those are available, and null when they are not

#### Scenario: Failures from both paths land in one table

- **WHEN** a failure originates from the EVENT_MESH path AND another originates from the POLLING path
- **THEN** both are stored as `SapSyncError` rows in the same store, distinguished only by their `source` value

### Requirement: Tag the origin path via `source`

The system SHALL tag each `SapSyncError` with a `source` value of `EVENT_MESH` or `POLLING` identifying which integration path produced the failure. `source` is the unification key that lets a single store serve both paths.

#### Scenario: Event-driven dead-letter is tagged EVENT_MESH

- **WHEN** the EVENT_MESH path records a failure
- **THEN** the stored `source` is `EVENT_MESH`

#### Scenario: Polling failure is tagged POLLING

- **WHEN** the POLLING path records a failure
- **THEN** the stored `source` is `POLLING`

### Requirement: Classify the failure stage via `stage`

The system SHALL classify each `SapSyncError` with a `stage` value of `FETCH` or `PROJECT`, orthogonal to `source`. `FETCH` means the data could not be obtained from SAP (e.g. TLS, auth, 4xx, 429, network). `PROJECT` means the data could not be mapped or persisted (e.g. ACL validation, DB constraint). `stage` MUST NOT be collapsed into `source`. For the POLLING path, `stage` MUST be derived precisely per leg (scan catch → `FETCH`, per-record catch → `PROJECT`). For the EVENT_MESH path, `stage` records `PROJECT` for all dead-lettered events as a known limitation: `@OnWorkerEvent('failed')` only receives the final `Error` at exhaustion and does not carry a reliable fetch-vs-project signal across BullMQ retry serialization; precise per-leg classification for EVENT_MESH is deferred until SAP Event Mesh is wired and the path can be exercised end-to-end.

#### Scenario: POLLING fetch-time failure is classified FETCH

- **WHEN** the POLLING path fails at the scan level (data could not be obtained from SAP)
- **THEN** the stored `stage` is `FETCH`

#### Scenario: POLLING projection-time failure is classified PROJECT

- **WHEN** the POLLING path fails while mapping or persisting a fetched record
- **THEN** the stored `stage` is `PROJECT`

#### Scenario: EVENT_MESH dead-letter records PROJECT stage (known limitation)

- **WHEN** the EVENT_MESH path dead-letters an event (BullMQ retries exhausted)
- **THEN** the stored `stage` is `PROJECT`
- **AND** precise FETCH vs PROJECT distinction for EVENT_MESH is deferred (see design.md D2-limitation)

### Requirement: Recording a failure MUST NOT break the caller

The system SHALL treat `SapSyncError` recording as non-load-bearing observability infrastructure: a failure to write the error MUST be caught, logged, and swallowed, never propagated. A failed recording MUST NOT cause a job retry nor abort the caller's flow. This mirrors `EventLogService`/`SyncStateService` (HR-MODULES-001).

#### Scenario: Write failure is swallowed

- **WHEN** the underlying create operation throws while recording a `SapSyncError`
- **THEN** the error is logged
- **AND** the exception is not rethrown to the caller
- **AND** no job retry is triggered by the recording failure

### Requirement: EVENT_MESH dead-letter records the error cause

The system SHALL record a `SapSyncError` with `source=EVENT_MESH` when the `SapSyncWorker` dead-letters an event (BullMQ retries exhausted), in addition to the existing `markDeadLettered` (which keeps `SapEventLog.status=DEAD_LETTERED`). The recorded row links to the originating event via `eventId` and carries `stage=PROJECT` (known limitation: precise FETCH/PROJECT classification for EVENT_MESH is deferred — see D2 in design.md). The `SapEventLog` schema is unchanged; the reason lives in `SapSyncError`.

#### Scenario: Exhausted event is recorded with its cause

- **WHEN** the worker's failed hook fires for an event whose retries are exhausted
- **THEN** `SapEventLog.status` is set to `DEAD_LETTERED` as before
- **AND** a `SapSyncError` is recorded with `source=EVENT_MESH`, the originating `eventId`, the `entityType`, `stage=PROJECT`, the `errorMessage` and the event `payload`

#### Scenario: Transient failure does not record an error row

- **WHEN** the worker's failed hook fires but the retries are NOT yet exhausted
- **THEN** no `SapSyncError` is recorded
- **AND** BullMQ is allowed to schedule the next retry

### Requirement: POLLING path records scan-level and per-record failures

The system SHALL record a `SapSyncError` with `source=POLLING` for each failure caught by the polling sync: the scan-level catch records `stage=FETCH` with no `entityKey`, and the per-record catch records `stage=PROJECT` with the record's `entityKey` and `payload`. One recording is added per existing catch; the polling file remains throwaway while the `SapSyncError` store is permanent.

#### Scenario: Scan-level failure recorded as FETCH without a key

- **WHEN** the polling scan fails at the scan level (e.g. the collection fetch throws)
- **THEN** a `SapSyncError` is recorded with `source=POLLING`, `stage=FETCH`, the `entityType`, the `errorMessage` and no `entityKey`

#### Scenario: Per-record failure recorded as PROJECT with the key and payload

- **WHEN** projecting a single polled record fails
- **THEN** a `SapSyncError` is recorded with `source=POLLING`, `stage=PROJECT`, the `entityType`, the record's `entityKey`, the `errorMessage` and the record as `payload`
- **AND** the scan continues with the remaining records

### Requirement: Read-only Sync Errors dashboard view

The system SHALL provide a read-only "Sync Errors" dashboard list over `SapSyncError` with columns `source`, `entityType`, `entityKey`, `stage`, `errorMessage` and `occurredAt`, filterable by `source` and `entityType` via the standard paginate `QueryStatement`, wired into the SAP monitoring navigation and routes. The view MUST NOT offer create, edit, delete, or replay actions — manual dead-letter replay remains out of scope.

#### Scenario: Errors are listed and filterable

- **WHEN** a user opens the Sync Errors view
- **THEN** the list shows the `source`, `entityType`, `entityKey`, `stage`, `errorMessage` and `occurredAt` of each recorded failure
- **AND** the user can filter the list by `source` and by `entityType`

#### Scenario: The view exposes no mutation actions

- **WHEN** a user views a Sync Errors entry
- **THEN** no create, edit, delete, or replay affordance is presented

