# sap-single-connection-label Specification

## Purpose
TBD - created by archiving change simplify-sap-single-connection. Update Purpose after archive.
## Requirements
### Requirement: Single SAP system, no persisted connection aggregate

The SAP integration MUST target exactly one SAP system and MUST NOT persist a connection
aggregate; connection configuration (base URL, token URL, client id/secret, transport type)
SHALL live only in env/SOPS as `SAP_CONNECTION_*`. Expressed schema-first per HR-CODEGEN-001:
the `SapConnection` aggregate's YAML is removed and the BC regenerated, so no
`sap-connection` backend module (`@app`/`@api`) and no `sap-connection` frontend module
exist.

#### Scenario: No SapConnection table or module

- **WHEN** the `sap-integration` BC is generated from its YAML schemas
- **THEN** there is no `SapConnection` aggregate, no `sap-connection` backend module, and no
  `sap-connection` frontend module
- **AND** the SAP OData connection is configured solely from `SAP_CONNECTION_*` env/SOPS
  variables read at boot by the auth adapters

#### Scenario: Connection config absent leaves the BC inert

- **WHEN** the `SAP_CONNECTION_*` variables for the selected transport are all absent
- **THEN** the BC stays inert (warns, the app boots, no SAP traffic) without requiring any
  database row to exist

### Requirement: `connectionId` is a nullable scalar label, not a foreign key

The `connectionId` field on `SapEventLog` and `SapSyncState` SHALL be a nullable scalar
(`varchar`) logical label and MUST NOT be a foreign key or relationship to any aggregate.
The conceptual key `(connectionId, entityType)` for `SapSyncState` SHALL be preserved over
the scalar columns; the composite-unique constraint remains a deferred migration over those
scalar columns. Expressed schema-first per HR-CODEGEN-001.

#### Scenario: EventLog connectionId is an optional label

- **WHEN** a `SapEventLog` row is created
- **THEN** its `connectionId` is a nullable string label with no FK constraint to a
  connection aggregate

#### Scenario: SyncState conceptual key over scalar columns

- **WHEN** a `SapSyncState` row is created or updated
- **THEN** `(connectionId, entityType)` still identifies the sync channel as a logical key
- **AND** the composite-unique constraint stays deferred (no FK dependency on a connection
  aggregate)

### Requirement: `connectionId` is sourced from the optional `SAP_CONNECTION_ID` env var

The system SHALL resolve `connectionId` from an optional env var `SAP_CONNECTION_ID` (a
logical label for the single SAP system) read via `ConfigService`, and MUST NOT perform a
database lookup to resolve it. The previous `SapEventMeshConsumer.resolveActiveConnectionId()`
method and its `SapIntegrationFindSapConnectionService` dependency MUST be removed.

#### Scenario: Label present is stamped through the pipeline

- **WHEN** `SAP_CONNECTION_ID` is set (e.g. `PRD-S4`) and a SAP event is ingested
- **THEN** that label is stamped onto the `SapEventLog` row, the enqueued BullMQ job payload,
  and the `SapSyncState` row

#### Scenario: Label absent yields null

- **WHEN** `SAP_CONNECTION_ID` is not set and a SAP event is ingested
- **THEN** `connectionId` is `null` on the `SapEventLog` row, the job payload, and
  `SapSyncState`, and processing continues without error

#### Scenario: No database lookup to resolve the connection

- **WHEN** the scheduler runs a drain tick
- **THEN** the active connection label is read once from configuration, not resolved from the
  database
- **AND** no `find`/query against any connection aggregate is performed

### Requirement: `connectionId` threading is preserved end to end

The system SHALL preserve the existing `connectionId` threading from the consumer through the
ingest handler, the BullMQ job payload, the sync worker, and the `SyncState` service, with
the only change being the source of the value (configuration instead of a database lookup).

#### Scenario: Threading shape unchanged

- **WHEN** an event is processed successfully
- **THEN** the same `connectionId` value flows consumer → ingest handler → BullMQ job →
  worker → `updateSyncState`, identical in shape to the prior behavior

#### Scenario: Resolve once per drain tick

- **WHEN** a drain tick processes a batch of messages
- **THEN** the `connectionId` label is resolved once for the tick and shared by every message
  in that drain

### Requirement: Monitoring filter keeps working over the scalar column

The `SapMonitoringQueryService` SHALL keep filtering by `connectionId`, now matching the
nullable scalar column, so the EventLog and SyncState monitoring views keep working with one
fewer related module.

#### Scenario: Filter by connection label

- **WHEN** a monitoring query is issued with a `connectionId` filter
- **THEN** results are filtered by equality against the scalar `connectionId` column

#### Scenario: Frontend views unaffected

- **WHEN** the EventLog or SyncState frontend view is opened
- **THEN** it renders correctly without depending on a `sap-connection` module

