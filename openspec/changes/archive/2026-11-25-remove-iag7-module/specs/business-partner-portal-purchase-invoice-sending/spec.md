# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The BTP adapter requests one XSUAA client-credentials token per call, with configuration read from the environment

**Reason**: It describes the IAG7 BTP adapter, which leaves catalyst; the portal never reads the BTP variables and boots without them.

**Migration**: The requirement is owned by the IAG7 repository, which holds the adapter. No product behavior changes.

### Requirement: The BTP body is one InvoiceDTO built from the invoice snapshot, per doc-13

**Reason**: The `InvoiceDTO` mapping is done by the IAG7 BTP adapter, which leaves catalyst. The portal-side part (the neutral snapshot and the missing-key-data failure) moves to "The send snapshot is neutral and fails before any call without its key data".

**Migration**: The mapping is owned by the IAG7 repository.

### Requirement: Taxes travel per line without a tax code, and a withholding is a negative entry

**Reason**: The negative entry and the `invoicePositionTaxDTO` shape are the BTP encoding of the IAG7 adapter. The withholding classification the portal makes is kept in "The send snapshot is neutral and fails before any call without its key data" (BR-BPP-PURCHASE-INVOICE-HEADER-078).

**Migration**: The encoding is owned by the IAG7 repository.

### Requirement: A credit note travels with H lines, absolute amounts and the original invoice number

**Reason**: The `H`/`S` indicator, the absolute values and `referenceInvoice` are the BTP encoding of the IAG7 adapter; the portal hands signed amounts and the original supplier invoice number as stored.

**Migration**: The encoding is owned by the IAG7 repository.
