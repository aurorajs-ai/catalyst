# business-partner-portal-purchase-invoice-sending Specification

## Purpose

Sending a purchase invoice that reached a ready-to-send state to the ERP, through a portal port whose adapter each installation chooses: the acknowledgement, the failure states with notice and manual retry, the idempotency of the job, and the confirmed-send event that starts archiving.

## Requirements

### Requirement: Sending is a portal port with an empty adapter, bound at the composition point

The portal SHALL declare its own "send purchase invoice" port. It receives a neutral invoice snapshot and returns an acknowledgement carrying the external id, or fails with a failure that says whether a retry can help. The portal SHALL ship an empty adapter that performs a simulated send: it calls nothing outside the process and returns a synthetic, unique acknowledgement id, so the whole product flow (acknowledgement, state, trace, event) runs end to end. Exactly one adapter SHALL be bound, by code, in the business-partner-portal composition point, with no environment switch; the product SHALL bind the empty adapter. An adapter that sends to a real ERP SHALL belong to the installation that uses it, implement the portal port through `@bridges/` (HR-BRIDGES-004), and SHALL NOT be reachable from the portal core barrels.

#### Scenario: Product flow with the empty adapter

- **WHEN** the empty adapter is bound and an invoice enters `APPROVED`
- **THEN** the invoice reaches `SENT` with a synthetic id in `externalId`, a `SENT_TO_ERP` trace row and the confirmed-send event, and no network call is made

#### Scenario: The composition point binds the empty adapter

- **WHEN** the business-partner-portal binding array is inspected
- **THEN** the send port is bound to the empty adapter

#### Scenario: An installation adopts the BTP adapter

- **WHEN** an installation replaces the empty binding with the sender bindings of its own ERP adapter (a BTP adapter, for example) in its composition point
- **THEN** the send job calls that adapter with no change to the portal core

### Requirement: An invoice is not sent twice when the job repeats

At most one live send job SHALL exist per invoice: the job id SHALL be deterministic per invoice, so a repeated enqueue while a job is waiting, delayed or running is absorbed, and a finished job of an earlier entry SHALL NOT block the job of a new entry. A job that runs again after the invoice left the ready category SHALL NOT call the adapter (see the first requirement). A retry after a transport failure MAY repeat the call to the adapter.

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

### Requirement: A confirmed send stores the acknowledgement and moves the invoice to SENT

A send is confirmed when the adapter returns an acknowledgement id. On confirmation the portal SHALL, in ONE transaction, write the id in `purchase-invoice-header.externalId`, write a `SENT_TO_ERP` trace row whose detail holds the id (and any non-error messages of the acknowledgement), and move the invoice from `APPROVED` to `SENT` through the automatic edge. A sent invoice is locked against edition.

#### Scenario: Acknowledgement stored

- **WHEN** the adapter acknowledges with the id `8994fd36-807a-400b-98db-d8048c6681df`
- **THEN** `externalId` is `8994fd36-807a-400b-98db-d8048c6681df`, a `SENT_TO_ERP` trace row holds the same id, and the invoice is in `SENT`

#### Scenario: Warning messages do not fail the send

- **WHEN** the acknowledgement carries an id and only warning messages
- **THEN** the send is confirmed and the trace detail keeps the messages

#### Scenario: Forced duplicate

- **WHEN** an invoice released with "forzar duplicada" is sent and the adapter returns the id the target system already holds for the same invoice
- **THEN** the send is confirmed with that id, so two portal invoices may share the same `externalId`

### Requirement: Failures end in ERROR with SEND_ERP_ERROR, and only a reprocess sends again

A failure the adapter marks retryable (`TRANSPORT`) SHALL be retried inside the job with exponential backoff, the number of attempts and the base delay read from environment configuration with defaults. A failure the adapter marks not retryable (`REJECTED`), or an invoice without the key data of the snapshot, SHALL NOT be retried. A rejection, the last failed attempt, or a failed enqueue SHALL write a `SEND_FAILED` trace row whose detail holds the failure kind, the HTTP status when there is one and the messages of the failure, and SHALL move the invoice to `ERROR` with the `SEND_ERP_ERROR` issue in the same transaction, only if it is still in a `READY_TO_SEND` category state. After the move commits, the `SAP_SEND_ERROR` notice SHALL be sent to the subscribed contacts of the invoice's legal entity. The invoice SHALL leave `ERROR` only through the reprocess, which clears `SEND_ERP_ERROR` and decides step 2 again, moving the invoice to `EXTENDING` or `EXTRACTED`; `PROCESSING` then runs every check again (master data may have changed since the failure) and, when the invoice reaches `APPROVED` again, its entry enqueues a new send job. There SHALL be no `ERROR` → `APPROVED` edge, no automatic edge out of `ERROR`, and no periodic send retry.

#### Scenario: Transient failure then success

- **WHEN** the first attempt fails with a retryable failure and the second returns an acknowledgement
- **THEN** the invoice ends in `SENT` with that id, and no `SEND_FAILED` row or notice is written

#### Scenario: Attempts exhausted

- **WHEN** every attempt fails with a retryable failure carrying HTTP status 503
- **THEN** after the last attempt a `SEND_FAILED` row with kind `TRANSPORT` and status 503 is written, the invoice is in `ERROR` with `SEND_ERP_ERROR`, and the `SAP_SEND_ERROR` notice is sent

#### Scenario: Error message

- **WHEN** the adapter fails with a not-retryable failure carrying an error message of the target system
- **THEN** no retry happens, a `SEND_FAILED` row with kind `REJECTED` holds the message, and the invoice is in `ERROR` with `SEND_ERP_ERROR`

#### Scenario: No id in the response

- **WHEN** the adapter fails with a not-retryable failure because the target system answered without an id
- **THEN** no retry happens and the invoice is in `ERROR` with kind `REJECTED`

#### Scenario: Client error

- **WHEN** the adapter fails with a not-retryable failure carrying HTTP status 400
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

### Requirement: The send snapshot is neutral and fails before any call without its key data

The portal SHALL hand the adapter a snapshot that carries the stored values with no ERP convention: signed amounts as stored, dates as `YYYY-MM-DD`, no tax code. Each tax row SHALL carry its percentage, its amount and `isWithholding`, resolved as BR-BPP-PURCHASE-INVOICE-HEADER-078 states. An invoice without `supplierInvoiceNumber`, `invoiceDate` or legal entity SHALL fail as not retryable before any adapter call.

#### Scenario: Missing key data

- **WHEN** an invoice without `supplierInvoiceNumber` is sent
- **THEN** the adapter is not called, the failure is not retryable and the invoice moves to `ERROR` with the `SEND_ERP_ERROR` issue and the detail in the trace

#### Scenario: Withholding from the catalog

- **WHEN** a line tax row is linked to an active catalog tax of category `WITHHOLDING`
- **THEN** the row travels with `isWithholding` true, whatever the sign of its amount

#### Scenario: Unmatched row

- **WHEN** a line tax row has no catalog tax and its amount has the sign opposite to the line net amount
- **THEN** the row travels with `isWithholding` true; with the same sign, or a zero amount, it travels with `isWithholding` false

#### Scenario: A credit line travels as stored

- **WHEN** an invoice has one line of net -100 with a 21 % tax of -21
- **THEN** the snapshot line carries net amount -100 and one tax row with percentage 21, amount -21 and no tax code
