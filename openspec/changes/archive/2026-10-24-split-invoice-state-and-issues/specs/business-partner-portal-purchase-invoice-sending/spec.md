## ADDED Requirements

### Requirement: A confirmed send stores the acknowledgement and moves the invoice to SENT

A send is confirmed when the adapter returns an acknowledgement id. For BTP that is an HTTP 200 whose `content[0]` is a non-empty id and whose `lstMessage` is `null`, empty, or holds no message of `messageType` `E`. On confirmation the portal SHALL, in ONE transaction, write the id in `purchase-invoice-header.externalId`, write a `SENT_TO_ERP` trace row whose detail holds the id (and any non-error messages), and move the invoice from `APPROVED` to `SENT` through the automatic edge. A sent invoice is locked against edition.

#### Scenario: Acknowledgement stored

- **WHEN** BTP answers `{ "content": ["8994fd36-807a-400b-98db-d8048c6681df"], "lstMessage": null }`
- **THEN** `externalId` is `8994fd36-807a-400b-98db-d8048c6681df`, a `SENT_TO_ERP` trace row holds the same id, and the invoice is in `SENT`

#### Scenario: Warning messages do not fail the send

- **WHEN** BTP answers with an id and a `lstMessage` holding only `W` messages
- **THEN** the send is confirmed and the trace detail keeps the messages

#### Scenario: Forced duplicate

- **WHEN** an invoice released with "forzar duplicada" is sent and BTP returns the id of the invoice it already holds with the same reference, supplier and year
- **THEN** the send is confirmed with that id, so two portal invoices may share the same `externalId`

### Requirement: Failures end in ERROR with SEND_ERP_ERROR, and only a reprocess sends again

A transport failure (network error, timeout, a failed token request, an HTTP 401 from the invoice endpoint, or an HTTP 5xx) SHALL be retried inside the job with exponential backoff, the number of attempts and the base delay read from environment configuration with defaults. A rejection SHALL NOT be retried: an HTTP 200 with any `messageType` `E` message, an HTTP 200 without an id in `content`, any other HTTP 4xx, or an invoice that cannot form the BTP key. A rejection, the last failed attempt, or a failed enqueue SHALL write a `SEND_FAILED` trace row whose detail holds the failure kind, the HTTP status when there is one and the BTP messages, and SHALL move the invoice to `ERROR` with the `SEND_ERP_ERROR` issue in the same transaction, only if it is still in a `READY_TO_SEND` category state. After the move commits, the `SAP_SEND_ERROR` notice SHALL be sent to the subscribed contacts of the invoice's legal entity. The invoice SHALL leave `ERROR` only through the reprocess, which clears `SEND_ERP_ERROR` and decides step 2 again, moving the invoice to `EXTENDING` or `EXTRACTED`; `PROCESSING` then runs every check again (master data may have changed since the failure) and, when the invoice reaches `APPROVED` again, its entry enqueues a new send job. There SHALL be no `ERROR` → `APPROVED` edge, no automatic edge out of `ERROR`, and no periodic send retry.

#### Scenario: Transient failure then success

- **WHEN** the first attempt times out and the second returns an acknowledgement
- **THEN** the invoice ends in `SENT` with that id, and no `SEND_FAILED` row or notice is written

#### Scenario: Attempts exhausted

- **WHEN** every attempt fails with an HTTP 503
- **THEN** after the last attempt a `SEND_FAILED` row with kind `TRANSPORT` and status 503 is written, the invoice is in `ERROR` with `SEND_ERP_ERROR`, and the `SAP_SEND_ERROR` notice is sent

#### Scenario: Error message

- **WHEN** BTP answers 200 with a `messageType` `E` message
- **THEN** no retry happens, a `SEND_FAILED` row with kind `REJECTED` holds the message, and the invoice is in `ERROR` with `SEND_ERP_ERROR`

#### Scenario: No id in the response

- **WHEN** BTP answers 200 with an empty `content`
- **THEN** no retry happens and the invoice is in `ERROR` with kind `REJECTED`

#### Scenario: Client error

- **WHEN** the invoice endpoint answers HTTP 400
- **THEN** no retry happens and the invoice is in `ERROR` with status 400

#### Scenario: Retry through a reprocess

- **WHEN** an authorized user reprocesses an invoice in `ERROR` holding `SEND_ERP_ERROR`
- **THEN** `SEND_ERP_ERROR` is cleared, the checks run again and, once the invoice reaches `APPROVED`, a new send job is enqueued

### Requirement: A failed archive leaves the invoice in SENT with ARCHIVE_FAILED

When the archive job of a `SENT` invoice exhausts its attempts or fails with an error a retry cannot
fix, it SHALL write the `ARCHIVE_FAILED` trace and set the `ARCHIVE_FAILED` issue in one transaction,
only while the invoice is still in the `SENT` category, and the invoice SHALL stay in `SENT`. An archive
that succeeds SHALL move the invoice to `ARCHIVED` and clear `ARCHIVE_FAILED` in the transaction of the
move. A retry is the existing re-enqueue of the `SENT` invoices of a legal entity after a successful
connection test. The timeout sweep SHALL NOT watch `SENT`, and an invoice in `SENT` SHALL never be
sent to the ERP again by a reprocess.

#### Scenario: The FTP upload fails

- **WHEN** every archive attempt of a `SENT` invoice fails
- **THEN** the invoice stays in `SENT` holding `ARCHIVE_FAILED`, with the `ARCHIVE_FAILED` trace

#### Scenario: A retry succeeds

- **WHEN** the connection test of its legal entity succeeds and the re-enqueued archive job uploads the
  file
- **THEN** the invoice is in `ARCHIVED` without `ARCHIVE_FAILED`

### Requirement: Approved invoices are sent by a queue job, one invoice per call

When an invoice enters a state whose category is `READY_TO_SEND` (`APPROVED`), the portal SHALL enqueue one send job for that invoice after the transaction of the move commits. The trigger SHALL be the category of the entered state, not a fixed state code, and every path that moves an invoice there (the business `APPROVE`, the hold release) SHALL reach it. Each job SHALL send exactly one invoice in one call to the adapter. The job SHALL rebuild the invoice snapshot from persisted data on every attempt, and SHALL act only while the stored state of the invoice is still of category `READY_TO_SEND`; otherwise it SHALL end without sending and without writing.

A failed enqueue SHALL NOT leave the invoice silently in the ready state: it SHALL be traced as a send failure and the invoice SHALL move to `ERROR` with `SEND_ERP_ERROR`.

#### Scenario: Approval enqueues

- **WHEN** an invoice moves from `PROCESSING` to `APPROVED` and the move commits
- **THEN** one send job for that invoice is enqueued

#### Scenario: A client-configured state of the same category enqueues

- **WHEN** an invoice enters a client-configured state whose category is `READY_TO_SEND`
- **THEN** one send job for that invoice is enqueued

#### Scenario: Another category does not enqueue

- **WHEN** an invoice enters `IN_REVIEW` or `BLOCKED`
- **THEN** no send job is enqueued

#### Scenario: The invoice left the ready category before the job ran

- **WHEN** a send job runs for an invoice whose stored state is no longer of category `READY_TO_SEND`
- **THEN** the adapter is not called and the invoice, its trace and its `externalId` are unchanged

#### Scenario: The queue is unavailable

- **WHEN** enqueuing the send job of an invoice that entered `APPROVED` fails
- **THEN** a `SEND_FAILED` trace row records the enqueue error and the invoice moves to `ERROR` with `SEND_ERP_ERROR`

## MODIFIED Requirements

### Requirement: An invoice is not sent twice when the job repeats

At most one live send job SHALL exist per invoice: the job id SHALL be deterministic per invoice, so a repeated enqueue while a job is waiting, delayed or running is absorbed, and a finished job of an earlier entry SHALL NOT block the job of a new entry. A job that runs again after the invoice left the ready category SHALL NOT call the adapter (see the first requirement). A retry after a transport failure MAY repeat the call to BTP; it is safe because BTP keys an invoice on `reference` + supplier + year and answers a repeat with the same id (doc-13, probe 02).

#### Scenario: Repeated enqueue

- **WHEN** the send of an invoice is enqueued twice before the first job runs
- **THEN** the adapter is called once

#### Scenario: Job runs again after a confirmed send

- **WHEN** a send job for an invoice already in `SENT` runs again
- **THEN** the adapter is not called and `externalId` and the trace are unchanged

#### Scenario: New entry after an error

- **WHEN** an invoice that ended in `ERROR` with `SEND_ERP_ERROR` is reprocessed and reaches `APPROVED` again
- **THEN** a new send job runs although the previous job of that invoice is retained as failed

### Requirement: A confirmed send emits the sent event after commit

After the transaction of a confirmed send commits, the portal SHALL emit the domain event `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` carrying the invoice id, its legal entity id and the acknowledgement id. It is the extension point of archiving (T-168). It SHALL NOT be emitted for a failed send, for a job that skips, or when the transaction rolls back.

#### Scenario: Event on confirmation

- **WHEN** a send is confirmed and its transaction commits
- **THEN** one `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` event is emitted with the invoice id, the legal entity id and the acknowledgement id

#### Scenario: No event on failure

- **WHEN** a send ends in `ERROR` with `SEND_ERP_ERROR`
- **THEN** no sent event is emitted

## REMOVED Requirements

### Requirement: A confirmed send stores the acknowledgement and moves the invoice to SENT_TO_SAP

**Reason**: `SENT_TO_SAP` is retired; the sent state is `SENT`.
**Migration**: See "A confirmed send stores the acknowledgement and moves the invoice to SENT".

### Requirement: Failures end in SEND_ERROR with the detail and a notice, and only a manual retry sends again

**Reason**: `SEND_ERROR` and `READY_TO_SEND` are retired; a send failure is the `SEND_ERP_ERROR` issue
in `ERROR`, and the retry is a reprocess of the whole invoice.
**Migration**: See "Failures end in ERROR with SEND_ERP_ERROR, and only a reprocess sends again".

### Requirement: Ready invoices are sent by a queue job, one invoice per call

**Reason**: `READY_TO_SEND` and `SEND_ERROR` are retired; the ready state is `APPROVED` and the manual send retry is a reprocess.
**Migration**: See "Approved invoices are sent by a queue job, one invoice per call".
