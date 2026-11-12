## MODIFIED Requirements

### Requirement: Step 2 is a portal port with an Anthropic adapter and an empty adapter

The portal SHALL define its own step 2 port with two adapters. The Anthropic adapter reads the requested fields and, when asked, the reconciliation of a doubtful invoice, with structured output (a JSON schema answer). The empty adapter answers no field and no reconciliation, so every step 1 value stays as it is. Exactly one adapter SHALL be bound, in the business-partner-portal composition point, by code and without any environment switch. The core of the bounded context SHALL NOT load the Anthropic SDK through its barrels.

#### Scenario: Empty adapter wired

- **WHEN** a project binds the empty adapter and an invoice that is not doubtful runs step 2
- **THEN** no field is replaced, every requested field is traced with outcome `NOT_FOUND`, and the
  invoice reaches `EXTRACTED` with an empty `stepTwoDiscrepancies`

#### Scenario: Empty adapter on a doubtful invoice

- **WHEN** a project binds the empty adapter and a doubtful invoice runs step 2
- **THEN** no value is replaced, no reconciliation action is recorded, and the invoice is in
  `IN_REVIEW` with `DOUBTFUL_DOCUMENT`

#### Scenario: Core barrels stay SDK-free

- **WHEN** the business-partner-portal core barrels are imported with the Anthropic SDK made to throw
  on load
- **THEN** the import succeeds

### Requirement: Step 2 replaces only machine-written values and marks discrepancies

For every field it reads, step 2 SHALL compare three values: the current value, the value the pipeline extracted (the `extractedData` snapshot, or the snapshot `extraFields` for a header custom field) and the step 2 answer. It SHALL write the step 2 value only while the current value still equals the extracted value. A different current value was written by a person and SHALL be kept (`KEPT_HUMAN_CORRECTION`). A field with no extracted value counts as extracted empty, and so does every line custom field and every header custom field of an invoice whose snapshot has no `extraFields`. An answer without the field SHALL NOT be a failure, and the value stays (`NOT_FOUND`). An answer equal to the current value is `EQUAL`. A field is discrepant when the extracted value and the step 2 value both exist and differ. Custom-field values SHALL be written through the custom-field value store, and fixed values through the invoice. The snapshot SHALL take each replaced value, in the same transaction. Step 2 SHALL never create or delete a position. An answer for a `positionNumber` the invoice does not have SHALL be dropped and traced.

A fixed TEXT answer SHALL be read with the rule of the column it targets. The country is read as step 1 reads it (an alpha-2 code, upper-cased, or nothing) and the currency as a three-letter code, upper-cased. Any fixed text longer than its column SHALL NOT be written. An answer that cannot be read that way counts as `NOT_FOUND`, with its raw text in the trace. A value of an ENCRYPTED custom field SHALL NOT be written and SHALL NOT appear in plaintext in the trace: its entry carries a null `stepOneValue` and a null `stepTwoValue`. The OCR extra fields of an ENCRYPTED header definition SHALL NOT be stored in `extractedData.extraFields`.

#### Scenario: Replace an unchanged value

- **WHEN** step 1 read `invoiceDate` `2026-10-01`, nobody changed it, and step 2 reads `2026-10-02`
- **THEN** the invoice date becomes `2026-10-02`, the outcome is `REPLACED`, the field is discrepant,
  and the snapshot holds `2026-10-02`

#### Scenario: Keep a human correction

- **WHEN** a reviewer changed `supplierInvoiceNumber` after step 1 and a profile field is read for the
  first time on reprocess
- **THEN** the reviewer's value stays and the outcome is `KEPT_HUMAN_CORRECTION`

#### Scenario: Fill an empty custom field

- **WHEN** the line custom field `locator` is empty on position 2 and step 2 reads `ABC123` for it
- **THEN** the value is saved through the custom-field store for position 2, the outcome is `REPLACED`,
  and the field is not discrepant

#### Scenario: The model does not find the field

- **WHEN** the answer has no value for a requested field
- **THEN** the current value stays, the outcome is `NOT_FOUND`, and the run is not a failure

#### Scenario: A country the column cannot hold

- **WHEN** step 2 answers `Spain` for `supplierCountryCode`
- **THEN** nothing is written, the outcome is `NOT_FOUND` and the trace keeps `Spain`; an answer `es` is written as `ES`

#### Scenario: A text longer than its column

- **WHEN** step 2 answers a 129-character `supplierCity` (the column holds 128)
- **THEN** nothing is written, the outcome is `NOT_FOUND` and the header update cannot fail on it

#### Scenario: An ENCRYPTED field leaves no plaintext

- **WHEN** a requested custom field is ENCRYPTED, step 1 read `plain-1` and step 2 answers `plain-2`
- **THEN** nothing is written, the outcome is `NOT_FOUND`, and the trace entry holds null for both values; `plain-1` is not in `extractedData.extraFields` either

#### Scenario: An ENCRYPTED answer for an unknown position

- **WHEN** the answer carries an ENCRYPTED line field for `positionNumber` 7 and the invoice has 5 positions
- **THEN** the dropped entry keeps the position number and the code, and its value is null

#### Scenario: Unknown position

- **WHEN** the answer carries line values for `positionNumber` 7 and the invoice has 5 positions
- **THEN** no position is created and the trace lists the dropped answer

### Requirement: Every step 2 run leaves one trace of the fields it read

A successful step 2 run that requested at least one field SHALL record one `EXTRACTION_STEP_TWO_FIELDS_READ` trace in the transaction that writes its values. It holds the model and the prompt version of the call, one entry per requested field and position: scope, origin, code, `positionId` for a line field, `stepOneValue`, `stepTwoValue`, outcome (`REPLACED`, `KEPT_HUMAN_CORRECTION`, `NOT_FOUND` or `EQUAL`) and `isDiscrepant`. It also lists the dropped line answers. The trace is a record: the review screen shows it, and no step SHALL read it to decide the flow.

#### Scenario: One trace per run

- **WHEN** step 2 reads three header fields and one line field over two positions
- **THEN** one `EXTRACTION_STEP_TWO_FIELDS_READ` trace holds the model, the prompt version and five
  entries with their values and outcomes, and no entry carries a confidence

### Requirement: Step 2 runs in EXTENDING and ends in EXTRACTED

When step 2 is needed, extraction completion SHALL move the invoice from `RECEIVED` to `EXTENDING`
(ENTRY category) and stop. The step 2 decision SHALL travel to nothing else: no trace SHALL record it
for a later step, and no step SHALL read the trace to decide the flow. After that move commits,
entering `EXTENDING` SHALL enqueue one step 2 job whose payload is only the invoice id. The job SHALL
act only while the invoice is still in `EXTENDING`. It SHALL call the model only when the decision of
that moment has a field to read or a reconciliation to make. A successful run SHALL write its values
and move the invoice out of `EXTENDING` in one transaction: to `IN_REVIEW` adding `DOUBTFUL_DOCUMENT`
when the invoice's doubt is open (its document is `DOUBTFUL` and `doubtAcceptedAt` is null), whether or
not the reconciliation reconciled, and to `EXTRACTED` otherwise; entering `EXTRACTED` enqueues the
processing job (doc-15 decision 7). A failed enqueue SHALL be traced as `EXTRACTION_HANDLER_ERROR`
with the step `EXTRACTION_STEP_TWO_ENQUEUE` and SHALL move the invoice to `IN_REVIEW` with
`EXTENDING_FAILED`.

#### Scenario: Step 2 needed

- **WHEN** extraction completes for an invoice whose effective profile has a field
- **THEN** the invoice is in `EXTENDING`, no check has run, and one job with only the invoice id is
  queued after the commit

#### Scenario: Step 2 ends

- **WHEN** the step 2 job succeeds for an invoice that is not doubtful
- **THEN** its values and the move to `EXTRACTED` commit together, and the processing job is enqueued

#### Scenario: A doubtful invoice always ends in review

- **WHEN** the step 2 job succeeds for a doubtful invoice whose reconciliation answers `reconciled:
  true`
- **THEN** the reconciled values, the trace and the move to `IN_REVIEW` with `DOUBTFUL_DOCUMENT` commit
  together

#### Scenario: Nothing new to read on an open doubt

- **WHEN** the job runs for a doubtful, not accepted invoice that was already reconciled and has no
  unread profile field
- **THEN** the model is not called, nothing but the move is written, and the invoice is in
  `IN_REVIEW` with `DOUBTFUL_DOCUMENT`

#### Scenario: The job finds the invoice elsewhere

- **WHEN** a step 2 job runs for an invoice that is no longer in `EXTENDING`
- **THEN** it ends without calling the model and without writing

#### Scenario: A failed enqueue is visible

- **WHEN** the job cannot be enqueued after the invoice entered `EXTENDING`
- **THEN** the failure is traced as `EXTRACTION_HANDLER_ERROR` and the invoice is in `IN_REVIEW` with
  `EXTENDING_FAILED`

### Requirement: Step 2 stores its discrepant fields on the invoice

A successful step 2 run that called the model SHALL write, in the transaction of its move, the invoice
column `stepTwoDiscrepancies`: the list of the profile fields whose read is discrepant (the step 1
value and the step 2 value both exist and differ), one entry `{ scope, origin, code, positionId }` per
field and position, `positionId` null for a header field. The list SHALL replace the previous one, so
it holds only the discrepancies of the last run; a run with no discrepant read SHALL write an empty
list. A value changed by the reconciliation SHALL NOT be a discrepancy: it is recorded in the
reconciliation trace. The entries SHALL carry no value: the values stay in the
`EXTRACTION_STEP_TWO_FIELDS_READ` trace, which only people read. Only portal code SHALL write the
column, and the manual transition to `EXTRACTED` SHALL empty it. A discrepancy SHALL NOT be an issue
and SHALL NOT move the invoice by itself: the business table decides through its `DISCREPANCY_*`
fields (BR-BPP-PURCHASE-INVOICE-HEADER-048).

#### Scenario: One field differs

- **WHEN** step 1 read `invoiceDate` `2026-10-01` and step 2 reads `2026-10-02` as a profile field
- **THEN** the invoice reaches `EXTRACTED` with `stepTwoDiscrepancies` holding one entry for
  `invoiceDate` (scope `HEADER`, `positionId` null) and no value, and no issue is set

#### Scenario: A line field differs on one position

- **WHEN** step 2 reads `locator` on positions 1 and 2 and only position 2 is discrepant
- **THEN** `stepTwoDiscrepancies` holds one `locator` entry with the id of position 2

#### Scenario: A filled gap is not a discrepancy

- **WHEN** step 2 fills a field step 1 did not read and every other read is equal or not found
- **THEN** the invoice reaches `EXTRACTED` with an empty `stepTwoDiscrepancies`

#### Scenario: A reconciled total is not a discrepancy

- **WHEN** the reconciliation of a doubtful invoice applies a new `totalAmount`
- **THEN** `stepTwoDiscrepancies` holds no `totalAmount` entry

### Requirement: Exhausted attempts send the invoice to review with EXTENDING_FAILED

A failure of the model call SHALL be retried with exponential backoff. The number of attempts and the
delay are configured by environment variables. When the attempts run out, or on a failure retrying
cannot fix (a refusal or a cut answer of the model, a missing or invalid model key, an unreadable
document), the failure SHALL be traced as `EXTRACTION_HANDLER_ERROR` with step
`EXTRACTION_STEP_TWO`, and the invoice SHALL move from `EXTENDING` to `IN_REVIEW` with
`EXTENDING_FAILED` in the same transaction. A failed run SHALL write no value and SHALL NOT count as
the invoice's reconciliation. Entering `IN_REVIEW` sends the `INVOICE_IN_REVIEW` notice.
The invoice has two manual, role-gated exits, both clearing `EXTENDING_FAILED` in their transaction:
the move to `EXTRACTED` (without step 2) and the repeat `IN_REVIEW` → `EXTENDING`, which the reprocess
operation picks for an invoice holding `EXTENDING_FAILED` and which enqueues the step 2 job again and
ends as a successful run ends, or back in `IN_REVIEW` with `EXTENDING_FAILED` when it fails again. The
repeat SHALL be refused with 409 when the invoice does not hold `EXTENDING_FAILED` (see the lifecycle
capability).

#### Scenario: Retry then succeed

- **WHEN** the first model call fails and the second succeeds for an invoice that is not doubtful
- **THEN** the invoice reaches `EXTRACTED` and no failure trace is written

#### Scenario: Attempts exhausted

- **WHEN** every attempt fails
- **THEN** an `EXTRACTION_HANDLER_ERROR` trace with step `EXTRACTION_STEP_TWO` is written and the
  invoice is in `IN_REVIEW` with `EXTENDING_FAILED`

#### Scenario: Correct and reprocess

- **WHEN** an authorized user moves that invoice to `EXTRACTED`
- **THEN** `EXTENDING_FAILED` is cleared, the processing job runs the checks, and step 2 does not run

#### Scenario: Repeat step 2 after a transient failure

- **WHEN** an authorized user moves an `IN_REVIEW` invoice holding `EXTENDING_FAILED` to `EXTENDING`
- **THEN** `EXTENDING_FAILED` is cleared, a new step 2 job runs without calling the OCR, and on success
  the invoice reaches `EXTRACTED` with the fields the model read

#### Scenario: Repeat a failed reconciliation

- **WHEN** the step 2 run of a doubtful invoice failed and an authorized user repeats it
- **THEN** the repeat asks for the reconciliation again, and on success the invoice is in `IN_REVIEW`
  with `DOUBTFUL_DOCUMENT` and the reconciled values

#### Scenario: The repeat fails again

- **WHEN** the repeated step 2 run exhausts its attempts
- **THEN** the invoice is back in `IN_REVIEW` with `EXTENDING_FAILED`

### Requirement: The step 2 job builds its prompt from persisted data on every attempt

On every attempt, the step 2 job SHALL build its request from persisted data: the original document, `extractedData`, the current header and positions, and the effective profile. Nothing SHALL come from the memory of the run that enqueued it. For each requested field, the request SHALL carry its scope and code, the dictionary context, the effective profile context and the admitted values when there are any. Line fields SHALL be asked per stored position, identified by its `positionNumber`. When the reconciliation is requested, the request SHALL also carry the step 1 reading from the `extractedData` snapshot (header, positions with their taxes, tax breakdown), the stored doubt reasons, and the profile context of each reconciled field.

#### Scenario: Context per field

- **WHEN** the supplier profile declares `locator` (LINE) with a context and two admitted values, and
  the dictionary has its own context
- **THEN** the request carries, for `locator`, the dictionary context, the supplier context and both
  admitted values

#### Scenario: A retried attempt uses current data

- **WHEN** an attempt is retried after the previous one failed
- **THEN** the request is built again from the data stored at that moment

#### Scenario: A repeat uses current data

- **WHEN** a reviewer edited a line of an invoice holding `EXTENDING_FAILED` and repeats step 2
- **THEN** the request lists the line as it is stored now

#### Scenario: The reconciliation reads the step 1 snapshot

- **WHEN** the reconciliation is requested for an invoice whose snapshot holds subtotal 221.21, tax
  40.15 and total 235.54 with the reason `TOTALS_DO_NOT_RECONCILE`
- **THEN** the request carries those three values, the positions and breakdown of the snapshot and
  that reason

## ADDED Requirements

### Requirement: Step 2 is decided on every return to the flow and asks the model only for what is new

Step 2 SHALL be decided at the end of extraction, in `RECEIVED`, and again every time an `IN_REVIEW` or `ERROR`
invoice returns to the flow through the supplier master release (`IN_REVIEW`) or the reprocess, always after the
identification that runs just before for the profile (resolve and the supplier-identification table):
the profile reads the supplier rows only when the invoice has a supplier, so a decision taken without
it is taken again. The three returns share one routine (identify, decide, move to `EXTENDING` or
`EXTRACTED`). Step 2 is needed when either of these holds:

- the effective extraction profile of the invoice (BR-BPP-PARTNER-EXTRACTION-FIELD-001) has at least
  one field, required or not, that no successful step 2 run of this invoice has requested yet;
- the invoice's doubt is open: its document is `DOUBTFUL` and `doubtAcceptedAt` is null, whether or not
  its supplier is concluded.

The model SHALL be asked for the reconciliation only while the doubt is open and no successful run of
this invoice has made it (doc-15 decision 5), and for the profile fields not requested yet (doc-15
Flow 6). The fields a successful run requested, and whether it made the reconciliation, SHALL be stored
in the `extractedData` snapshot in the transaction of that run; the trace SHALL NOT be read for it.
While the reconciliation is requested, the reconciled header fields SHALL NOT also be requested as
profile fields: their profile context travels with the reconciliation, and they count as requested.
With no supplier, the profile SHALL still be computed from the global and legal-entity levels. No other
decision SHALL be taken: no confidence is read, `PROCESSING`, and the generic manual transition to
`EXTRACTED` (a literal move the person chose) run without step 2. The manual repeat `IN_REVIEW` →
`EXTENDING` of an invoice holding `EXTENDING_FAILED` re-reads with the same function and the data of
that moment.

#### Scenario: Profile with a field

- **WHEN** an invoice completing extraction has an effective profile with one optional field and is
  not doubtful
- **THEN** step 2 is needed and the invoice moves to `EXTENDING`

#### Scenario: Nothing to read

- **WHEN** the profile is empty and the invoice is not doubtful
- **THEN** step 2 is not needed and the invoice moves from `RECEIVED` to `EXTRACTED`

#### Scenario: A doubtful invoice without a concluded supplier

- **WHEN** extraction completes for a doubtful invoice whose CIF matches no supplier
- **THEN** step 2 is needed and the invoice moves to `EXTENDING`, where the reconciliation is requested

#### Scenario: A reconciled field of the profile is asked once

- **WHEN** a doubtful invoice's profile declares `totalAmount` with a context
- **THEN** the request asks for the reconciliation with that context and does not list `totalAmount`
  among the profile fields

#### Scenario: Reprocess with nothing new

- **WHEN** a reviewer reprocesses an `IN_REVIEW` invoice that is not doubtful and whose profile fields
  were all requested before
- **THEN** the invoice moves to `EXTRACTED` and the model is not called

#### Scenario: Reprocess an open doubt

- **WHEN** a reviewer reprocesses a doubtful, not accepted invoice that was already reconciled
- **THEN** the invoice moves to `EXTENDING` and the job, with nothing to ask, moves it to `IN_REVIEW`
  with `DOUBTFUL_DOCUMENT` without calling the model

#### Scenario: Reprocess after accepting the doubt

- **WHEN** a reviewer reprocesses an invoice whose doubt was accepted and whose profile fields were all
  requested before
- **THEN** the invoice moves to `EXTRACTED`

#### Scenario: A manual move to EXTRACTED never calls the model

- **WHEN** a reviewer moves an invoice to `EXTRACTED` with the generic transition and its profile has
  fields
- **THEN** `PROCESSING` runs without step 2

#### Scenario: The supplier release decides again

- **WHEN** the supplier master release returns an invoice that was decided without a supplier, and
  the profile of the new supplier has a field not requested before
- **THEN** step 2 is needed and the invoice moves to `EXTENDING`

#### Scenario: No supplier

- **WHEN** an invoice completing extraction has no supplier and its legal entity template declares a
  field
- **THEN** step 2 is needed and the field is requested with the legal entity level row

### Requirement: Step 2 calls the model streamed, with a high effort and a checked stop reason

The Anthropic adapter SHALL call the model read from `businessPartnerPortal.extractionStepTwo.model`
(seeded `claude-sonnet-5-5`) with a structured-output JSON schema, a high effort and a 32 000-token
output limit. In direct mode it SHALL stream the call and read the final message; in batch mode it
SHALL send the same parameters in the batch. It SHALL check the stop reason before reading the content:
a refusal or an answer cut by the output limit SHALL be a failure retrying cannot fix.

#### Scenario: Direct call parameters

- **WHEN** step 2 runs in direct mode
- **THEN** one streamed call is made with the configured model, a JSON schema output, a high effort
  and 32 000 maximum tokens

#### Scenario: A cut answer

- **WHEN** the model stops because it reached the output limit
- **THEN** the content is not read and the invoice is in `IN_REVIEW` with `EXTENDING_FAILED`

### Requirement: A doubtful invoice gets one reconciliation of its figures in the step 2 call

When the reconciliation is requested, the same model call SHALL ask the model to validate the step 1
reading against the document and to make the figures reconcile so that subtotal + tax amount = total,
using only figures printed on the document or present in the step 1 reading: it MAY add or subtract
printed figures, discard a printed figure that does not belong to the invoice or move it to another
field, and SHALL NOT invent one. The answer SHALL carry:

- `actions`: each with `field`, `kind` (`confirm`, `correct`, `discard` or `reclassify`), `from`, `to`,
  `operation` (`{ operands, operator: add | subtract | none, result }`, or `null`), `evidence` (a list
  of literal fragments of the document) and `explanation` (one sentence);
- `reconciled` (boolean) and `humanReviewReason` (text, or `null`);
- the reconciled values of `supplierInvoiceNumber`, `invoiceDate`, `supplierTin`, `currencyCode`,
  `subtotal`, `taxAmount` and `totalAmount`.

The reconciliation SHALL NOT rewrite positions, line taxes nor the tax breakdown. It SHALL run at most
once per invoice: only a failed run is repeated (doc-15 decision 5).

#### Scenario: An answer with a correcting action

- **WHEN** the model answers an action `correct` on `totalAmount` from 1535.54 to 235.54 with the
  operation `subtract` of 1535.54 and 1300.00 giving 235.54, two evidence fragments and an
  explanation
- **THEN** the action is read with its operation, its evidence list and its explanation

#### Scenario: The model cannot reconcile

- **WHEN** the model answers `reconciled: false` with a `humanReviewReason`
- **THEN** the run succeeds, the reason is recorded, and the invoice is in `IN_REVIEW` with
  `DOUBTFUL_DOCUMENT`

### Requirement: The code checks each reconciliation action before applying it

Each action SHALL get exactly one outcome:

- `CONFIRMED`: a `confirm` action; it writes nothing;
- `INVALID_ARITHMETIC`: its operation does not hold within 0.01 (`add`: the sum of the operands;
  `subtract`: the first operand minus the others; `none`: one operand equal to the result), or it
  targets `subtotal`, `taxAmount` or `totalAmount` without an operation, or with a `to` that differs
  from the operation's result by more than 0.01; it writes nothing (doc-15 decision 6);
- `NOT_APPLICABLE`: its field is not one of the seven reconciled fields; it writes nothing;
- `UNREADABLE`: its `to` cannot be read with the rule of the column it targets; it writes nothing;
- `KEPT_HUMAN_CORRECTION`: the stored value no longer equals the step 1 value of the snapshot; it
  writes nothing;
- `SUPERSEDED`: a later valid changing action targets the same field;
- `APPLIED`: the last valid changing action of its field; its `to` is written to the invoice and to
  the snapshot.

The code SHALL NOT check the evidence against the document text: the reviewer checks it beside the
document. Valid actions SHALL be applied whether `reconciled` is true or false.

#### Scenario: A valid subtraction is applied

- **WHEN** nobody changed the total and the action `correct` on `totalAmount` declares `subtract` of
  1535.54 and 1300.00 with result 235.54 and `to` 235.54
- **THEN** the invoice and the snapshot hold 235.54 and the action is `APPLIED`

#### Scenario: Wrong arithmetic is not applied

- **WHEN** the same action declares the result 236.54
- **THEN** the total is unchanged and the action is `INVALID_ARITHMETIC`

#### Scenario: An amount without an operation is not applied

- **WHEN** an action `correct` on `taxAmount` has a `null` operation
- **THEN** the tax amount is unchanged and the action is `INVALID_ARITHMETIC`

#### Scenario: A human correction is kept

- **WHEN** a reviewer changed `supplierInvoiceNumber` before the reconciliation ran and an action
  corrects it
- **THEN** the reviewer's value stays and the action is `KEPT_HUMAN_CORRECTION`

#### Scenario: Two actions on one field

- **WHEN** two valid `correct` actions target `subtotal`, the second with `to` 199.87
- **THEN** the subtotal is 199.87, the second is `APPLIED` and the first `SUPERSEDED`

### Requirement: Every reconciliation leaves one trace with the model and the prompt version

A successful run that made the reconciliation SHALL record one `EXTRACTION_STEP_TWO_RECONCILED` trace
in the transaction of its move, holding the model, the prompt version, `reconciled`,
`humanReviewReason`, and every action as answered with its outcome. The trace is a record for the
reviewer and for measuring a new prompt (doc-15 decision 9); no step SHALL read it to decide the flow.

#### Scenario: The reconciliation is traced

- **WHEN** a reconciliation answers three actions, one of them with invalid arithmetic
- **THEN** one `EXTRACTION_STEP_TWO_RECONCILED` trace holds the model, the prompt version and the three
  actions, the invalid one with outcome `INVALID_ARITHMETIC`

## REMOVED Requirements

### Requirement: Step 2 is decided when an invoice returns to the flow, and only when needed

**Reason**: The low-confidence trigger is removed and the decision gains the once-per-invoice reconciliation and the profile fields not requested yet (doc-15 decisions 2 and 5, Flow 6). Replaced by "Step 2 is decided on every return to the flow and asks the model only for what is new".
**Migration**: Delete the `extractionStepTwo.confidenceThreshold` key-value; invoices read before this change get their profile fields and, when doubtful and not accepted, their reconciliation once on their next return to the flow.
