# business-partner-portal-purchase-invoice-sending Specification

## Purpose

Sending a purchase invoice that reached a ready-to-send state to the ERP, through a portal port whose adapter each installation chooses: the acknowledgement, the failure states with notice and manual retry, the idempotency of the job, and the confirmed-send event that starts archiving. For ACME the adapter targets ACME's BTP app as measured in doc-13.

## Requirements

### Requirement: Sending is a portal port with an empty adapter, bound at the composition point

The portal SHALL declare its own "send purchase invoice" port. It receives a neutral invoice snapshot and returns an acknowledgement carrying the external id, or fails with a failure that says whether a retry can help. The portal SHALL ship an empty adapter that performs a simulated send: it calls nothing outside the process and returns a synthetic, unique acknowledgement id, so the whole product flow (acknowledgement, state, trace, event) runs end to end. Exactly one adapter SHALL be bound, by code, in the business-partner-portal composition point, with no environment switch; the product SHALL bind the empty adapter. The BTP adapter SHALL belong to the `acme` bounded context, implement the portal port through `@bridges/` (HR-BRIDGES-003), and SHALL NOT be reachable from the portal core barrels or from the product composition point.

#### Scenario: Product flow with the empty adapter

- **WHEN** the empty adapter is bound and an invoice enters `APPROVED`
- **THEN** the invoice reaches `SENT` with a synthetic id in `externalId`, a `SENT_TO_ERP` trace row and the confirmed-send event, and no network call is made

#### Scenario: The composition point binds the empty adapter

- **WHEN** the business-partner-portal binding array is inspected
- **THEN** the send port is bound to the empty adapter, and importing the composition point does not load any `acme` module

#### Scenario: An installation adopts the BTP adapter

- **WHEN** an installation replaces the empty binding with the `acme` BTP bindings in its composition point
- **THEN** the send job calls the BTP adapter with no change to the portal core

### Requirement: The BTP adapter requests one XSUAA client-credentials token per call, with configuration read from the environment

While the BTP adapter is bound, it SHALL read the invoice endpoint URL, the token URL, the client id and the client secret from environment variables (the SOPS-encrypted `.env`), never from code or key-value. If any of the four is missing or blank, the backend SHALL fail to boot with a message that names the missing variables and contains no value. While the empty adapter is bound, none of them is read and boot succeeds without them. For every send the adapter SHALL request a new token from the token URL with `Authorization: Basic base64(clientId:clientSecret)` and the form body `grant_type=client_credentials&response_type=token`, and SHALL call the invoice endpoint with `Authorization: Bearer <token>` and a JSON body. The client secret, the token and the authorization headers SHALL NOT be logged, traced, returned or sent anywhere but to the token URL and the invoice endpoint.

#### Scenario: Partial configuration fails boot

- **WHEN** the backend boots with the BTP adapter bound and `ACME_BTP_CLIENT_SECRET` missing
- **THEN** boot fails with an error that names `ACME_BTP_CLIENT_SECRET` and carries no configured value

#### Scenario: Empty adapter needs no BTP configuration

- **WHEN** the backend boots with the empty adapter bound and none of the four BTP variables set
- **THEN** boot succeeds

#### Scenario: A token per call

- **WHEN** two invoices are sent one after the other through the BTP adapter
- **THEN** two token requests are made, one before each invoice call, each with Basic authentication and the client-credentials form body

#### Scenario: A failure does not leak the secret

- **WHEN** the token request or the invoice call fails
- **THEN** the trace detail and the log contain the failure kind and the HTTP status, and contain neither the client secret nor the token

### Requirement: The BTP body is one InvoiceDTO built from the invoice snapshot, per doc-13

The BTP adapter SHALL send a JSON array holding exactly one `InvoiceDTO`, mapped as the doc-13 tables state. In particular:

- `internalId` = the portal invoice id; `reference` = `supplierInvoiceNumber`; `invoiceDate` = the invoice `date` column as a UTC instant at midnight (`YYYY-MM-DDT00:00:00.000Z`), with no time-zone shift; `invoiceAmount` = `totalAmount` in absolute value.
- `supplierDocument` and `supplierName` = the supplier snapshot of the header (`supplierTin`, `supplierLegalName`); `supplierNumber` = the external id of the header's business partner. Because a supplier association by tax-id equivalence assigns the Spanish supplier and copies its data into the header (BR-BPP-PURCHASE-INVOICE-HEADER-006), a consolidated foreign invoice travels with the associated Spanish supplier's data.
- `companyCode` = the legal entity external id; `companyName` and `companyDocument` = the header's `legalEntityLegalName` and `legalEntityTin`; `companyAddress` and `companyCity` = the legal entity's first address line and city.
- Per line: `quantity` (absolute value), `netAmount` = the line net amount in absolute value, `totalAmount` = the absolute value of the line net amount plus the signed contribution of its taxes, `description` and `text` = the line description, `assignment` = the line custom value with key `locator`, `pax` = empty.
- `invoiceTaxDTO[]` = the header tax breakdown (`taxPercent`, `amount`, `netAmount` = its base), under the same sign rule as the line taxes.
- Fields doc-13 marks as not sent (`clientId`, `clientDocument`, `taxType`, `rate`, `taxAmount`, `validateAmount`, `glAccount`, `beginDate`, `endDate`, commissions, discounts, any `taxCode`) SHALL NOT be sent. A text without value SHALL travel as an empty string.

An invoice without `supplierInvoiceNumber` or `invoiceDate` cannot form the BTP key (`reference` + supplier + year): the send SHALL fail as unrecoverable before any call.

#### Scenario: Basic invoice

- **WHEN** an invoice with `invoiceDate` 2026-10-15, one line of net 100 with a 10 % tax of 10, and total 110 is sent
- **THEN** the body is an array of one `InvoiceDTO` with `invoiceDate` `2026-10-15T00:00:00.000Z`, `internalId` equal to the invoice id, `invoiceAmount` 110, one line with `netAmount` 100, `totalAmount` 110, `debitCreditIndicator` `S` and one `invoicePositionTaxDTO` entry `{ taxPercent: 10, amount: 10, netAmount: 100 }`, and no `taxCode`

#### Scenario: Consolidated foreign supplier

- **WHEN** an invoice read from a foreign supplier was associated to its Spanish supplier and that supplier's data was copied into the header
- **THEN** `supplierNumber`, `supplierDocument` and `supplierName` carry the Spanish supplier's external id, tax id and name

#### Scenario: References without value

- **WHEN** the business partner or the legal entity has no external id
- **THEN** `supplierNumber` or `companyCode` travels as an empty string and the send proceeds

#### Scenario: Locator not defined yet

- **WHEN** a line has no custom value with key `locator`
- **THEN** `assignment` travels as an empty string

#### Scenario: Missing key data

- **WHEN** an invoice without `supplierInvoiceNumber` is sent
- **THEN** no call is made, the failure is unrecoverable and the invoice moves to `ERROR` with the `SEND_ERP_ERROR` issue and the detail in the trace

### Requirement: Taxes travel per line without a tax code, and a withholding is a negative entry

Each line SHALL carry one `invoicePositionTaxDTO` entry per stored line tax, with `taxPercent`, `amount` and `netAmount` (= the line net amount, absolute), and never a `taxCode`. A tax row whose catalog tax has category `WITHHOLDING` or `RENTAL_WITHHOLDING` (BR-BPP-PURCHASE-INVOICE-HEADER-020) SHALL travel with `-|percentage|` and `-|amount|`; any other row SHALL travel with `|percentage|` and `|amount|`. The rule SHALL hold on `S` and `H` lines alike, because the indicator gives the line sign and the withholding sign is relative to the line. A row with no catalog tax (unmatched) SHALL NOT block the send: it SHALL travel as a withholding when its stored amount has the sign opposite to its line net amount, and as an ordinary tax otherwise, mirroring the candidate filter of BR-BPP-PURCHASE-INVOICE-HEADER-019. An invoice with an ambiguous tax never reaches a ready state (BR-BPP-PURCHASE-INVOICE-HEADER-019), so the send has no case for it.

#### Scenario: VAT with surcharge

- **WHEN** a line of net 100 carries a 21 % tax of 21 and a 5.2 % surcharge of 5.2
- **THEN** the line carries two entries, `{ 21, 21, 100 }` and `{ 5.2, 5.2, 100 }`, and `totalAmount` 126.2

#### Scenario: Withholding

- **WHEN** a line of net 100 carries a 21 % VAT of 21 and a 15 % row whose catalog tax is a `WITHHOLDING`, stored with amount 15
- **THEN** the line carries `{ 21, 21, 100 }` and `{ -15, -15, 100 }`, and `totalAmount` 106

#### Scenario: Unmatched tax

- **WHEN** a line tax has no catalog tax and the legal entity sends invoices with unmatched taxes
- **THEN** the invoice is sent, and the row travels as read in absolute value as an ordinary tax entry

### Requirement: A credit note travels with H lines, absolute amounts and the original invoice number

Each line's `debitCreditIndicator` SHALL be `H` when its net amount is negative and `S` otherwise (zero included). Every amount and quantity SHALL travel in absolute value, `invoiceAmount` included. `referenceInvoice` SHALL be the header's `originalSupplierInvoiceNumber`, or an empty string when it has none.

#### Scenario: Credit note

- **WHEN** an invoice whose original supplier invoice number is `F-2026-001` has one line of net -100 with a 21 % tax of -21 and total -121
- **THEN** the line travels as `H` with `netAmount` 100, `totalAmount` 121 and the entry `{ 21, 21, 100 }`, `invoiceAmount` is 121, and `referenceInvoice` is `F-2026-001`

#### Scenario: Ordinary invoice

- **WHEN** an invoice has no original supplier invoice number and only positive lines
- **THEN** every line travels as `S` and `referenceInvoice` is an empty string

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
