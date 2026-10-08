# sap-delta-pull-ingestion Specification

## Purpose

Defines the second ingress path of `sap-integration`: a generic, scheduled OData delta extraction driven by one configuration row per business object. It stores every extracted record as a row that a consumer processes later, and it leaves the Event Mesh path untouched.

## Requirements

### Requirement: Each business object is declared as a pull source in an editable table

The system SHALL keep one pull source row per business object, editable from the admin panel, holding: a unique business object code, the OData service, the entity set, the key field, an optional `$expand`, an optional `$select`, the creation date, creation time, change date and change time field names, `pageSize` (default 500), `intervalMinutes` (default 15), `overlapSeconds` (default 600), `maxAttempts` (default 5), `retentionDays` (default 30) and `isActive` (default false). Only sources with `isActive = true` MUST be extracted. With no source row the pull path MUST do nothing.

#### Scenario: A source row is created from the panel

- **WHEN** an operator creates a source for `BusinessPartner` with its entity set and date and time field names
- **THEN** the row is stored with the defaults for the fields left empty, and with `isActive = false`

#### Scenario: One source per business object

- **WHEN** an operator creates a second source with a business object code that already exists
- **THEN** the creation is rejected

#### Scenario: Inactive or absent sources are never extracted

- **WHEN** the application boots with no source row, or only sources with `isActive = false`
- **THEN** no extraction runs

### Requirement: Extraction is generic and driven only by the source row

The extraction cycle SHALL read the service, entity set, key field, `$expand`, `$select`, field names, page size and overlap from the source row, and MUST NOT contain the name of any business entity. When the source declares `$select`, the request MUST also select the key field and the four date and time fields. Extraction MUST reuse the existing SAP connection, authentication and client.

#### Scenario: A second business object needs no code

- **WHEN** an operator adds an active source for another entity set with its own field names
- **THEN** that entity is extracted by the same cycle, with no code change

#### Scenario: Declared selection keeps the fields the cycle needs

- **WHEN** a source declares `$select` without its date, time or key fields
- **THEN** the request selects the declared fields plus the key field and the four date and time fields

### Requirement: The delta filter covers changed and never-modified records

Each extraction cycle SHALL read two passes. Pass A MUST read the records whose change date is not null, ordered by change date, change time and key. Pass B MUST read the records whose change date is null, ordered by creation date, creation time and key. Pass A MUST run before pass B. The records of a pass MUST be only those later than the lower bound of the pass, and the lower bound is compared on the date and time pair as one value.

#### Scenario: A never-modified record is extracted by its creation date

- **WHEN** a record has an empty change date and a creation date and time later than the lower bound
- **THEN** pass B returns it and the cycle stores it

#### Scenario: A modified record is extracted by its change date

- **WHEN** a record has a change date and time later than the lower bound
- **THEN** pass A returns it and the cycle stores it

#### Scenario: A record whose date is set but whose time is empty fails the cycle

- **WHEN** a record returned in a pass has its pass date set and its paired time null
- **THEN** the cycle fails naming the field and the record key, with stage `PROJECT`, and the watermark does not move

### Requirement: Each pass is paged strictly after the last record read

Within a pass, the cycle SHALL request pages of `pageSize` records and MUST continue each next page with a filter strictly after the date, time and key of the last record of the previous page. The cycle MUST NOT page with `$skip`. A pass MUST end when a page returns fewer than `pageSize` records.

#### Scenario: The next page continues after the last record read

- **WHEN** a page returns `pageSize` records
- **THEN** the next request filters strictly after the date, time and key of the last record of that page and carries no `$skip`

#### Scenario: A short page ends the pass

- **WHEN** a page returns fewer than `pageSize` records
- **THEN** the pass ends and no further request is made for it

#### Scenario: A record changed while the cycle runs is not skipped

- **WHEN** a record already read is changed in SAP while the cycle is paging
- **THEN** the records not yet read are still returned by the following pages
- **AND** the changed record may be returned again later in the cycle

### Requirement: The first page of each pass re-reads an overlap before the watermark

The first page of each pass SHALL use as lower bound the watermark of that pass minus `overlapSeconds`, computed on the date and time pair and carrying across midnight correctly. The overlap MUST NOT apply to the next pages of a pass. When a pass has no watermark, its first page MUST carry no lower bound, so the first cycle is a full load of that pass.

#### Scenario: Overlap is subtracted from the watermark

- **WHEN** the pass A watermark is `2026-10-08` `00:05:00` and `overlapSeconds` is 600
- **THEN** the lower bound of the first page of pass A is `2026-10-07` `23:55:00`

#### Scenario: Each pass starts at its own watermark

- **WHEN** a source has a pass A watermark and a different pass B watermark
- **THEN** the first page of pass A starts at the pass A watermark minus the overlap, and the first page of pass B at the pass B watermark minus the overlap

#### Scenario: A change inside the overlap is read again

- **WHEN** a record changed within `overlapSeconds` before the watermark
- **THEN** the next cycle extracts it again and stores a new row for it

#### Scenario: The first cycle is a full load

- **WHEN** a source has no watermark
- **THEN** the first page of pass A requests every record with a change date, and the first page of pass B requests every record without one

#### Scenario: A pass without a watermark is a full load while the other is not

- **WHEN** a source has a pass A watermark and no pass B watermark
- **THEN** pass A starts at its watermark minus the overlap and pass B requests every record without a change date

### Requirement: The watermark advances only when the whole batch is stored

The system SHALL keep one watermark per pass in the source row, each as the SAP-side date and time of the last record that pass stored: the pass A watermark (`watermarkDate`, `watermarkTime`) from the change date and time, and the pass B watermark (`creationWatermarkDate`, `creationWatermarkTime`) from the creation date and time. The cycle MUST store every page as records before it writes the watermarks, and MUST write them together. Each watermark MUST advance only from the last record of its own pass. A pass that reads no record MUST leave its own watermark unchanged. A cycle that fails MUST leave both watermarks where they were. A watermark pair with only one half set MUST fail the cycle as `PROJECT` before any request. The watermarks MUST remain editable from the panel.

#### Scenario: The watermark moves after the last page is stored

- **WHEN** a cycle stores all its pages
- **THEN** the source row holds the pass A watermark from the last record of pass A and the pass B watermark from the last record of pass B

#### Scenario: A change stamped during a long pass B is read next cycle

- **WHEN** pass A ends reading a record changed at 10:00, pass B runs on and ends at 12:00, and a record is changed in SAP at 11:00
- **THEN** the pass A watermark is 10:00, not 12:00
- **AND** the next cycle reads the record changed at 11:00 in pass A

#### Scenario: A half-set watermark pair fails the cycle

- **WHEN** only one of `watermarkDate`/`watermarkTime`, or only one of `creationWatermarkDate`/`creationWatermarkTime`, is set
- **THEN** the cycle fails with stage `PROJECT` before any request to SAP

#### Scenario: A failure midway leaves the watermark in place

- **WHEN** the read of page N fails after pages 1 to N-1 were stored
- **THEN** the watermark is unchanged
- **AND** the records of pages 1 to N-1 stay stored with status `PENDING`

#### Scenario: An empty cycle keeps the watermark

- **WHEN** both passes return no record
- **THEN** both watermarks are unchanged

#### Scenario: Rewinding the watermark forces a re-extraction

- **WHEN** an operator sets a watermark of a source to an earlier value from the panel
- **THEN** the next cycle extracts again, in the pass of that watermark, the records later than that value minus the overlap

### Requirement: Each extracted record is stored as a row with its payload and status

The system SHALL store each extracted record as one row with its business object code, its SAP key (the value of the source's key field), the raw OData payload as received, with no mapping, and a `status` of `PENDING`, `PROCESSED` or `FAILED` (default `PENDING`). The cycle MUST store the records of each page before it requests the next one. Rows are append-only: a record extracted again produces a new row.

#### Scenario: A page is stored as one row per record

- **WHEN** a page returns 500 records
- **THEN** 500 rows are stored with status `PENDING`, each with its SAP key and its raw payload

#### Scenario: An overlapped record yields a second row

- **WHEN** the same record is extracted by two cycles
- **THEN** two rows exist for its SAP key and the earlier one is not modified

### Requirement: A pull record carries the state its consumer needs

Each pull record row SHALL carry the fields a consumer uses to mark it: `status` (`PENDING`, `PROCESSED` or `FAILED`), `attempts`, an error message and a processed timestamp; each source row SHALL carry `maxAttempts`, the attempt limit after which a `FAILED` row is no longer retryable. The pull path MUST NOT delete a row whose status is not `PROCESSED`. The consumer that reads and marks rows is out of this capability.

#### Scenario: A new row is pending with no attempts

- **WHEN** an extraction cycle stores a record
- **THEN** its row has status `PENDING`, `attempts` 0, no error message and no processed timestamp

#### Scenario: Only processed rows are ever deleted by the pull path

- **WHEN** the retention purge runs
- **THEN** no `PENDING` or `FAILED` row is deleted, whatever its age

### Requirement: Processed records are purged by retention

At the end of each cycle the system SHALL delete the `PROCESSED` records of that business object whose processed timestamp is older than the source's `retentionDays`. The purge MUST NOT delete a `PENDING` or `FAILED` row.

#### Scenario: An old processed row is purged

- **WHEN** a cycle ends and a `PROCESSED` row of that business object was processed more than `retentionDays` days ago
- **THEN** the row is deleted

#### Scenario: Unprocessed rows are never purged

- **WHEN** a cycle ends and a `PENDING` or `FAILED` row is older than `retentionDays`
- **THEN** the row is kept

### Requirement: The end of every cycle emits a doorbell per business object

When a cycle ends, whether it succeeded or failed, and provided it held the source lock, the system SHALL emit one in-process event named `sapIntegration.sapPullRecord.pending.<businessObjectCode>` with no payload, even when the cycle stored no new row. The consumer of the business object MUST read the pending rows from the table, not from the event.

#### Scenario: A cycle with new rows emits the doorbell

- **WHEN** a cycle of `BusinessPartner` stores rows and ends
- **THEN** the event `sapIntegration.sapPullRecord.pending.BusinessPartner` is emitted once

#### Scenario: A cycle with no new rows emits the doorbell

- **WHEN** a cycle of `BusinessPartner` stores no row and ends successfully
- **THEN** the same event is emitted once

#### Scenario: A failed cycle emits the doorbell

- **WHEN** a cycle fails after storing some rows
- **THEN** the event is emitted once, after the failure, and the rows stored remain `PENDING`

#### Scenario: A cycle that did not get the lock emits nothing

- **WHEN** a job finds the source lock held by another cycle
- **THEN** it emits no doorbell

### Requirement: Extraction runs as a scheduled queue job per active source

The system SHALL schedule one repeating job per active source, in the `sap-pull` queue, at the source's `intervalMinutes`, and the queue MUST be visible in the Queue Manager. A failed job MUST be retried up to 3 attempts with an exponential backoff of 60000 ms, and each retry MUST re-read from the persisted watermark. A job whose source is missing or inactive MUST do nothing.

#### Scenario: An active source gets a scheduled job

- **WHEN** a source with `isActive = true` and `intervalMinutes = 15` exists
- **THEN** a repeating job for that source runs every 15 minutes in the `sap-pull` queue
- **AND** the queue and its runs are listed in the Queue Manager

#### Scenario: A failed cycle is retried with backoff

- **WHEN** a cycle fails on its first attempt
- **THEN** the job is retried after the backoff, up to 3 attempts in total, reading from the persisted watermark

#### Scenario: A job of a removed source does nothing

- **WHEN** a job runs for a source that was deleted or deactivated after the job was queued
- **THEN** no request is made to SAP and nothing is stored

### Requirement: Scheduled jobs follow the source rows

The system SHALL reconcile the set of scheduled jobs with the active sources at application boot and whenever a source is created, updated, upserted or deleted through the application. Reconciling MUST create or update the job of every active source and remove the job of every source that is inactive or deleted. A write of the watermark by the extraction itself MUST NOT trigger a reconcile.

#### Scenario: Boot schedules the active sources

- **WHEN** the application boots with two active sources
- **THEN** two repeating jobs exist, one per source

#### Scenario: Changing the interval from the panel takes effect without a restart

- **WHEN** an operator changes `intervalMinutes` of an active source
- **THEN** the job of that source runs at the new interval

#### Scenario: Deactivating a source removes its job

- **WHEN** an operator sets `isActive = false` on a source or deletes it
- **THEN** its repeating job is removed

#### Scenario: A source with an invalid interval is skipped, not fatal

- **WHEN** an active source has an `intervalMinutes` that is not a positive integer
- **THEN** it gets no job and an error naming the source and the value is logged
- **AND** the other active sources are still scheduled, stale jobs are still removed, and the boot does not fail

#### Scenario: A watermark write does not reconcile

- **WHEN** a cycle writes the watermark of its source
- **THEN** no reconcile of the scheduled jobs is triggered

### Requirement: Two extractions of the same source never run at once

The system SHALL take a per-source lock before a cycle starts and MUST release it on every exit path. A job that does not obtain the lock MUST complete without extracting.

#### Scenario: A second cycle of the same source is skipped

- **WHEN** a cycle of a source is running and a job for the same source starts, on this or another instance
- **THEN** the second job does not obtain the lock, completes without a request to SAP and leaves the watermark untouched

#### Scenario: Different sources run independently

- **WHEN** cycles of two different sources start at the same time
- **THEN** each obtains its own lock

#### Scenario: The lock is released after a failure

- **WHEN** a cycle fails
- **THEN** the lock is released and the next job of that source can obtain it

### Requirement: A failed cycle throws and leaves its rows pending

A failure at any point of a cycle MUST surface as a job failure and MUST NOT be swallowed. The records already stored MUST stay `PENDING`, and each failure MUST be tagged `FETCH` when SAP could not be read and `PROJECT` when storing records or the watermark failed. Recording the failure in `SapSyncState` and in `SapSyncError` is specified by `sap-integration-monitoring` and `sap-sync-error-tracking`.

#### Scenario: A SAP error fails the job as FETCH

- **WHEN** SAP answers a page request with an error that the client does not recover from
- **THEN** the job fails with stage `FETCH`

#### Scenario: A body that is not an OData collection fails the job as FETCH

- **WHEN** SAP answers a page request with a success status and a body that is not an OData collection
- **THEN** the job fails with stage `FETCH` and the pass does not end as if it had read no records

#### Scenario: A non-string key fails the cycle as PROJECT

- **WHEN** a record's key field is not a non-empty string
- **THEN** the cycle fails with stage `PROJECT` naming the key field and stating that the keyset filter supports only `Edm.String` keys

#### Scenario: A storage error fails the job as PROJECT

- **WHEN** storing a page of records, or the watermark, fails
- **THEN** the job fails with stage `PROJECT`

### Requirement: The Event Mesh path is unchanged by the pull path

The pull path SHALL NOT alter the Event Mesh ingress, its ingest, its worker, its projection or the `SapEventLog`. A pull cycle MUST NOT write any `SapEventLog` row and MUST NOT call the event projection.

#### Scenario: A pull cycle leaves the event log untouched

- **WHEN** a pull cycle stores records
- **THEN** no `SapEventLog` row is created or modified, and the event projection is not called

#### Scenario: The event path behaves as before

- **WHEN** an Event Mesh notification is received while pull sources are active
- **THEN** it is ingested, queued in `sap-sync`, processed and projected exactly as without the pull path

### Requirement: No full-scan poller exists

The system SHALL NOT include a scheduled scan of an OData collection that reads it without a `$filter` and without a persisted watermark. The `SAP_SYNC_POLL_*` configuration MUST have no effect.

#### Scenario: The old polling switch does nothing

- **WHEN** the application boots with `SAP_SYNC_POLL_ENABLED=true`
- **THEN** no scan of any OData collection runs, and only the active pull sources are extracted
