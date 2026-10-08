## MODIFIED Requirements

### Requirement: Classify the failure stage via `stage`

The system SHALL classify each `SapSyncError` with a `stage` value of `FETCH` or `PROJECT`, orthogonal to `source`. `FETCH` means the data could not be obtained from SAP (e.g. TLS, auth, 4xx, 429, network). `PROJECT` means the data could not be mapped or persisted (e.g. ACL validation, DB constraint). `stage` MUST NOT be collapsed into `source`. For the POLLING path, `stage` MUST be derived per failed extraction cycle: `FETCH` when the read from SAP failed, `PROJECT` when storing the extracted records or the watermark in Aurora failed. For the EVENT_MESH path, `stage` records `PROJECT` for all dead-lettered events as a known limitation: `@OnWorkerEvent('failed')` only receives the final `Error` at exhaustion and does not carry a reliable fetch-vs-project signal across BullMQ retry serialization; precise per-leg classification for EVENT_MESH is deferred until SAP Event Mesh is wired and the path can be exercised end-to-end.

#### Scenario: POLLING fetch-time failure is classified FETCH

- **WHEN** a POLLING extraction cycle fails while reading from SAP
- **THEN** the stored `stage` is `FETCH`

#### Scenario: POLLING projection-time failure is classified PROJECT

- **WHEN** a POLLING extraction cycle fails while storing the extracted records or the watermark
- **THEN** the stored `stage` is `PROJECT`

#### Scenario: EVENT_MESH dead-letter records PROJECT stage (known limitation)

- **WHEN** the EVENT_MESH path dead-letters an event (BullMQ retries exhausted)
- **THEN** the stored `stage` is `PROJECT`
- **AND** precise FETCH vs PROJECT distinction for EVENT_MESH is deferred (see design.md D2-limitation)

## ADDED Requirements

### Requirement: POLLING path records one error per failed extraction cycle

The system SHALL record one `SapSyncError` with `source=POLLING` when a delta pull extraction cycle of a business object exhausts its retries. The row carries `stage` (`FETCH` or `PROJECT`), `entityType` set to the business object code, the `errorMessage` and no `entityKey`. A failed attempt that BullMQ will retry MUST NOT record a row. Failures of individual extracted records do not produce `SapSyncError` rows: they live on the pull record row (`FAILED`, attempts, error message), written by its consumer.

#### Scenario: Exhausted SAP read is recorded as FETCH without a key

- **WHEN** a cycle of business object `BusinessPartner` fails reading from SAP on its last allowed attempt
- **THEN** a `SapSyncError` is recorded with `source=POLLING`, `stage=FETCH`, `entityType='BusinessPartner'`, the `errorMessage` and no `entityKey`

#### Scenario: Exhausted storage failure is recorded as PROJECT

- **WHEN** a cycle fails storing records or the watermark on its last allowed attempt
- **THEN** a `SapSyncError` is recorded with `source=POLLING`, `stage=PROJECT`, `entityType` equal to the business object code and no `entityKey`

#### Scenario: A retryable failure records nothing

- **WHEN** a cycle attempt fails and further attempts remain
- **THEN** no `SapSyncError` is recorded

#### Scenario: A consumer failure on a pull record does not create a SapSyncError

- **WHEN** a consumer marks a pull record `FAILED`
- **THEN** no `SapSyncError` row is created for it

## REMOVED Requirements

### Requirement: POLLING path records scan-level and per-record failures

**Reason**: It describes the throwaway full-scan poller, which is deleted. The delta pull extraction replaces it and records one error per failed extraction cycle instead of one per scanned record.
**Migration**: See the requirement "POLLING path records one error per failed extraction cycle".
