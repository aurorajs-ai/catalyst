# business-partner-portal-purchase-invoice-extraction-step-two Specification

## Purpose
The optional second extraction step of a purchase invoice. Once the supplier is identified, a model reads the fields of the effective extraction profile and the low-confidence fields, with the context of each one. The step then reconciles its answer with step 1 and marks the discrepancies.

## Requirements

### Requirement: Step 2 is a portal port with an agent adapter and an empty adapter

The portal SHALL define its own step 2 port with two adapters. The agent adapter reads the requested
fields by running the invoice agents through the agent port of `tools`, and the active version
chooses the provider. The empty adapter answers no field, so every step 1 value stays as it is.
Exactly one adapter SHALL be bound, in the business-partner-portal composition point, by code and
without any environment switch. The bounded context SHALL NOT import a provider SDK.

#### Scenario: Empty adapter wired

- **WHEN** a project binds the empty adapter and an invoice runs step 2
- **THEN** no field is replaced, every requested field is traced with outcome `NOT_FOUND`, and the
  invoice reaches `EXTRACTED` with an empty `stepTwoDiscrepancies`

#### Scenario: Core barrels stay SDK-free

- **WHEN** the business-partner-portal barrels, the agent adapter included, are imported with every
  provider SDK made to throw on load
- **THEN** the import succeeds

### Requirement: Step 2 replaces only machine-written values and marks discrepancies

For every field it reads, step 2 SHALL compare three values: the current value, the value the pipeline extracted (the `extractedData` snapshot, or the snapshot `extraFields` for a header custom field) and the step 2 answer. It SHALL write the step 2 value only while the current value still equals the extracted value. A different current value was written by a person and SHALL be kept (`KEPT_HUMAN_CORRECTION`). A field with no extracted value counts as extracted empty, and so does every line custom field and every header custom field of an invoice whose snapshot has no `extraFields`. An answer without the field SHALL NOT be a failure, and the value stays (`NOT_FOUND`). An answer equal to the current value is `EQUAL`. A field is discrepant when the extracted value and the step 2 value both exist and differ. Custom-field values SHALL be written through the custom-field value store, and fixed values through the invoice. The snapshot SHALL take each replaced value with a null confidence, in the same transaction. Step 2 SHALL never create or delete a position. An answer for a `positionNumber` the invoice does not have SHALL be dropped and traced.

A fixed TEXT answer SHALL be read with the rule of the column it targets. The country is read as step 1 reads it (an alpha-2 code, upper-cased, or nothing) and the currency as a three-letter code, upper-cased. Any fixed text longer than its column SHALL NOT be written. An answer that cannot be read that way counts as `NOT_FOUND`, with its raw text in the trace. A value of an ENCRYPTED custom field SHALL NOT be written and SHALL NOT appear in plaintext in the trace: its entry carries a null `stepOneValue` and a null `stepTwoValue`. The OCR extra fields of an ENCRYPTED header definition SHALL NOT be stored in `extractedData.extraFields`.

#### Scenario: Replace an unchanged value

- **WHEN** step 1 read `invoiceDate` `2026-10-01`, nobody changed it, and step 2 reads `2026-10-02`
- **THEN** the invoice date becomes `2026-10-02`, the outcome is `REPLACED`, the field is discrepant,
  and the snapshot holds `2026-10-02` with a null confidence

#### Scenario: Keep a human correction

- **WHEN** a reviewer changed `supplierInvoiceNumber` after step 1 and the invoice is reprocessed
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

### Requirement: Choice custom fields are read as option codes

For a custom field of type SELECT or MULTISELECT the step 2 request SHALL list the codes of the definition's active options and ask for one code (SELECT) or a list of codes (MULTISELECT). An answer SHALL be written as the id of the active option whose code it equals, which is the value the custom-field value store keeps. A SELECT answer that equals no active code SHALL be `NOT_FOUND` with the raw text in the trace. A MULTISELECT answer SHALL keep every code that matches an active option and discard the rest, SHALL record the discarded codes in the trace entry, and SHALL be `NOT_FOUND` when no code is valid. Choice values SHALL be compared by option code, and a MULTISELECT as a set whatever the order. A `NOT_FOUND` field of any type SHALL NOT be written: it keeps its current value. A field with no known definition SHALL never be written and its answer SHALL be `NOT_FOUND` with the raw text. A field of type ENCRYPTED SHALL never be written and SHALL be `NOT_FOUND` with null values, and its answer SHALL NOT appear in plaintext anywhere in the trace, neither in the entries nor in the dropped line answers.

#### Scenario: A SELECT answer is an active option code

- **WHEN** the SELECT custom field `cabinClass` has the active options `ECONOMY` and `BUSINESS`, nobody changed it, and step 2 answers `BUSINESS`
- **THEN** the value store receives the id of the `BUSINESS` option, and the outcome is `REPLACED`

#### Scenario: A SELECT answer outside the options

- **WHEN** step 2 answers `FIRST` for `cabinClass`
- **THEN** nothing is written, the outcome is `NOT_FOUND`, and the trace entry holds `FIRST`

#### Scenario: A MULTISELECT answer with an invalid code

- **WHEN** the MULTISELECT `services` has the active options `BAGGAGE` and `MEAL`, and step 2 answers `MEAL`, `LOUNGE` and `BAGGAGE`
- **THEN** the ids of `MEAL` and `BAGGAGE` are written, the outcome is `REPLACED`, and the trace entry lists `LOUNGE` as discarded

#### Scenario: A MULTISELECT answer with no valid code

- **WHEN** step 2 answers only `LOUNGE` and `SPA` for `services`
- **THEN** nothing is written, the outcome is `NOT_FOUND`, and both codes are listed as discarded

#### Scenario: A MULTISELECT is compared as a set

- **WHEN** the stored set is `BAGGAGE` and `MEAL` and step 2 answers `MEAL` and `BAGGAGE`
- **THEN** the outcome is `EQUAL` and nothing is written

#### Scenario: Not found never writes

- **WHEN** the answer has no value for a requested field of any type
- **THEN** the field keeps its current value, an empty one stays empty, and the outcome is `NOT_FOUND`

### Requirement: Every step 2 run leaves one trace of the fields it read

A successful step 2 run SHALL record one `EXTRACTION_STEP_TWO_FIELDS_READ` trace in the transaction that writes its values. It holds one entry per requested field and position: scope, origin, code, `positionId` for a line field, `stepOneValue`, `stepOneConfidence`, `stepTwoValue`, outcome (`REPLACED`, `KEPT_HUMAN_CORRECTION`, `NOT_FOUND` or `EQUAL`) and `isDiscrepant`. It also lists the dropped line answers. The trace is a record: the review screen shows it, and no step SHALL read it to decide the flow.

#### Scenario: One trace per run

- **WHEN** step 2 reads three header fields and one line field over two positions
- **THEN** one `EXTRACTION_STEP_TWO_FIELDS_READ` trace holds five entries with their values and outcomes

### Requirement: Step 2 has a batch mode that defers the job without a failure

The agent adapter SHALL read the batch mode from key-value on every attempt; the model comes from
the active version of the agent. In batch mode it SHALL start a deferred run and return its
reference. The job SHALL then keep that reference, defer itself without recording a failure or
consuming an attempt as failed, and collect the result on a later pass. A pending poll SHALL collect
before it builds any context. A batch that ends without a usable result SHALL be a failure of that
attempt, and the job SHALL drop the reference first, so the next attempt submits again instead of
collecting the same ended batch. An agent without a version to run SHALL fail the job without
retries. A batch that waits longer than `businessPartnerPortal.processing.timeoutMinutes` is moved
to `ERROR` with `TIMEOUT` by the timeout sweep.

#### Scenario: Pending batch

- **WHEN** batch mode is on and the batch is still processing
- **THEN** the job is delayed, no failure is recorded, and the invoice stays in `EXTENDING`

#### Scenario: A pending poll builds no context

- **WHEN** a pass finds the batch still processing
- **THEN** the context (document, profile, definitions, current values) is not built

#### Scenario: Batch ended without a usable result

- **WHEN** a pass finds the batch `expired`, `canceled` or `errored`, or an answer the mapper
  rejects
- **THEN** the job data loses its reference, the attempt fails, and the next attempt submits a new
  request

#### Scenario: Batch ended

- **WHEN** a later pass finds the batch ended with a result
- **THEN** the result is reconciled as in direct mode and the invoice reaches `EXTRACTED`

#### Scenario: Missing model

- **WHEN** the agent has no active version
- **THEN** the job fails at once without retries and the invoice is in `IN_REVIEW` with
  `EXTENDING_FAILED`

#### Scenario: A reference from before the agent manager

- **WHEN** a pass collects a reference that no agent run holds
- **THEN** the job data loses its reference, the attempt fails, and the next attempt submits a new
  request

### Requirement: Step 2 runs in EXTENDING and ends in EXTRACTED

When step 2 is needed, extraction completion SHALL move the invoice from `RECEIVED` to `EXTENDING`
(ENTRY category) and stop. The step 2 decision SHALL travel to nothing else: no trace SHALL record it
for a later step, and no step SHALL read the trace to decide the flow. After that move commits,
entering `EXTENDING` SHALL enqueue one step 2 job whose payload is only the invoice id. The job SHALL
act only while the invoice is still in `EXTENDING`. A successful run SHALL write its values and move
the invoice from `EXTENDING` to `EXTRACTED` in one transaction; entering `EXTRACTED` enqueues the
processing job. A failed enqueue SHALL be traced as `EXTRACTION_HANDLER_ERROR` with the step
`EXTRACTION_STEP_TWO_ENQUEUE` and SHALL move the invoice to `IN_REVIEW` with `EXTENDING_FAILED`.

#### Scenario: Step 2 needed

- **WHEN** extraction completes for an invoice whose effective profile has a field
- **THEN** the invoice is in `EXTENDING`, no check has run, and one job with only the invoice id is
  queued after the commit

#### Scenario: Step 2 ends

- **WHEN** the step 2 job succeeds
- **THEN** its values and the move to `EXTRACTED` commit together, and the processing job is enqueued

#### Scenario: The job finds the invoice elsewhere

- **WHEN** a step 2 job runs for an invoice that is no longer in `EXTENDING`
- **THEN** it ends without calling the model and without writing

#### Scenario: A failed enqueue is visible

- **WHEN** the job cannot be enqueued after the invoice entered `EXTENDING`
- **THEN** the failure is traced as `EXTRACTION_HANDLER_ERROR` and the invoice is in `IN_REVIEW` with
  `EXTENDING_FAILED`

### Requirement: Step 2 stores its discrepant fields on the invoice

A successful step 2 run SHALL write, in the transaction of its move to `EXTRACTED`, the invoice column
`stepTwoDiscrepancies`: the list of the fields whose read is discrepant (the step 1 value and the step 2
value both exist and differ), one entry `{ scope, origin, code, positionId }` per field and position,
`positionId` null for a header field. The list SHALL replace the previous one, so it holds only the
discrepancies of the last run; a run with no discrepant read SHALL write an empty list. The entries
SHALL carry no value: the values stay in the `EXTRACTION_STEP_TWO_FIELDS_READ` trace, which only people
read. Only portal code SHALL write the column, and the manual transition to `EXTRACTED` SHALL empty it.
A discrepancy SHALL NOT be an issue and SHALL NOT move the invoice by itself: the business table
decides through its `DISCREPANCY_*` fields.

#### Scenario: One field differs

- **WHEN** step 1 read `invoiceDate` `2026-10-01` and step 2 reads `2026-10-02`
- **THEN** the invoice reaches `EXTRACTED` with `stepTwoDiscrepancies` holding one entry for
  `invoiceDate` (scope `HEADER`, `positionId` null) and no value, and no issue is set

#### Scenario: A line field differs on one position

- **WHEN** step 2 reads `locator` on positions 1 and 2 and only position 2 is discrepant
- **THEN** `stepTwoDiscrepancies` holds one `locator` entry with the id of position 2

#### Scenario: A filled gap is not a discrepancy

- **WHEN** step 2 fills a field step 1 did not read and every other read is equal or not found
- **THEN** the invoice reaches `EXTRACTED` with an empty `stepTwoDiscrepancies`

### Requirement: Exhausted attempts send the invoice to review with EXTENDING_FAILED

A failure of the model call SHALL be retried with exponential backoff. The number of attempts and the
delay are configured by environment variables. When the attempts run out, or on a failure retrying
cannot fix (a refusal or a cut answer of the model, a missing or invalid model key, an unreadable
document), the failure SHALL be traced as `EXTRACTION_HANDLER_ERROR` with step
`EXTRACTION_STEP_TWO`, and the invoice SHALL move from `EXTENDING` to `IN_REVIEW` with
`EXTENDING_FAILED` in the same transaction. Entering `IN_REVIEW` sends the `INVOICE_IN_REVIEW` notice.
The invoice has two manual, role-gated exits, both clearing `EXTENDING_FAILED` in their transaction:
the move to `EXTRACTED` (without step 2) and the repeat `IN_REVIEW` → `EXTENDING`, which the reprocess
operation picks for an invoice holding `EXTENDING_FAILED` and which enqueues
the step 2 job again and ends in `EXTRACTED`, or back in `IN_REVIEW` with `EXTENDING_FAILED` when it
fails again. The repeat SHALL be refused with 409 when the invoice does not hold `EXTENDING_FAILED`
(see the lifecycle capability).

#### Scenario: Retry then succeed

- **WHEN** the first model call fails and the second succeeds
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

#### Scenario: The repeat fails again

- **WHEN** the repeated step 2 run exhausts its attempts
- **THEN** the invoice is back in `IN_REVIEW` with `EXTENDING_FAILED`

### Requirement: Step 2 is decided when an invoice returns to the flow, and only when needed

Step 2 SHALL be decided at the end of extraction, in `RECEIVED`, and again every time an `IN_REVIEW` or `ERROR`
invoice returns to the flow through the supplier master release (`IN_REVIEW`) or the reprocess, always after the
identification that runs just before for the profile (resolve and the supplier-identification table):
the profile reads the supplier rows only when the invoice has a supplier, so a decision taken without
it is taken again. The three returns share one routine (identify, decide, move to `EXTENDING` or
`EXTRACTED`). Step 2 is needed when
either of these holds:

- the effective extraction profile of the invoice (BR-BPP-PARTNER-EXTRACTION-FIELD-001) has at least one field, required or not;
- a dictionary field with a value has a step 1 confidence below the key-value threshold `businessPartnerPortal.extractionStepTwo.confidenceThreshold`.

Only dictionary fields count for the low-confidence trigger: the fixed header and line fields from the `extractedData` confidences, and the header custom fields from `extractedData.extraFields`. A null threshold SHALL disable the low-confidence trigger and leave the profile trigger working. With no supplier, the profile SHALL still be computed from the global and legal-entity levels. No other decision SHALL be taken: `PROCESSING`, and the generic manual transition to `EXTRACTED` (a literal move the person chose) run without step 2. The manual repeat `IN_REVIEW` → `EXTENDING` of an invoice holding `EXTENDING_FAILED` re-reads the fields of the same function with the data of that moment.

#### Scenario: Profile with a field

- **WHEN** an invoice completing extraction has an effective profile with one optional field and no
  low-confidence field
- **THEN** step 2 is needed and the invoice moves to `EXTENDING`

#### Scenario: Low confidence only

- **WHEN** the profile is empty, the threshold is 0.8 and the step 1 confidence of `invoiceDate` is 0.6
  with a value
- **THEN** step 2 is needed and `invoiceDate` is requested with its dictionary context only

#### Scenario: Nothing to read

- **WHEN** the profile is empty and every dictionary field with a value has a confidence at or above the
  threshold, or the threshold is null
- **THEN** step 2 is not needed and the invoice moves from `RECEIVED` to `EXTRACTED`

#### Scenario: A low-confidence field outside the dictionary

- **WHEN** only a tax breakdown amount has a confidence below the threshold
- **THEN** step 2 is not needed, because the field has no dictionary entry

#### Scenario: A manual move to EXTRACTED never calls the model

- **WHEN** a reviewer moves an invoice to `EXTRACTED` with the generic transition and its profile has
  fields
- **THEN** `PROCESSING` runs without step 2

#### Scenario: The supplier release decides again

- **WHEN** the supplier master release returns an invoice that was decided without a supplier, and
  the profile of the new supplier has a field
- **THEN** step 2 is needed and the invoice moves to `EXTENDING`

#### Scenario: Reprocess decides again

- **WHEN** a reviewer reprocesses an `IN_REVIEW` invoice and its profile has fields
- **THEN** the invoice moves to `EXTENDING`; with no field it moves to `EXTRACTED`

#### Scenario: No supplier

- **WHEN** an invoice completing extraction has no supplier and its legal entity template declares a
  field
- **THEN** step 2 is needed and the field is requested with the legal entity level row

### Requirement: The step 2 job builds its prompt from persisted data on every attempt

On every attempt, the step 2 job SHALL build its request from persisted data: the original document, `extractedData`, the current header and positions, and the effective profile. Nothing SHALL come from the memory of the run that enqueued it. For each requested field, the request SHALL carry its scope and code, the dictionary context, the effective profile context and the admitted values when there are any. Line fields SHALL be asked per stored position, identified by its `positionNumber`.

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

### Requirement: A rejected custom-field write sends the invoice to review with EXTENDING_FAILED

Step 2 SHALL write the replaced columns, the replaced custom values, the snapshot, its trace and the move to `EXTRACTED` in one transaction: the writes run inside the transaction of the move, so a failure of either leaves the other undone and a retry starts from untouched data. When the custom-field value store rejects the write with a validation error (a required definition left empty, a value of the wrong type, an unknown key), the job SHALL NOT retry. It SHALL record an `EXTRACTION_HANDLER_ERROR` trace with the step `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES` and the reason, and move the invoice from `EXTENDING` to `IN_REVIEW` with `EXTENDING_FAILED` in one transaction. Nothing of the rejected write SHALL be kept, and no `EXTRACTION_STEP_TWO_FIELDS_READ` trace SHALL claim it. A database, network or server error SHALL stay retriable.

#### Scenario: A required custom field of another definition is empty

- **WHEN** step 2 replaces `invoiceDate` and fills `agencyCode`, and the value store rejects the write because another required custom field is empty
- **THEN** `invoiceDate` keeps its previous value, no `EXTRACTION_STEP_TWO_FIELDS_READ` trace exists, an `EXTRACTION_HANDLER_ERROR` trace names the step and the reason, the invoice is in `IN_REVIEW` with `EXTENDING_FAILED`, and the job is not retried

#### Scenario: A database failure during the write

- **WHEN** the write fails with a database error
- **THEN** nothing is kept, the invoice stays in `EXTENDING` and the job is retried with backoff

#### Scenario: The move fails after the writes ran

- **WHEN** the move to `EXTRACTED` is rejected after the step 2 writes were issued
- **THEN** the writes roll back with it, the invoice stays in `EXTENDING`, and the retry reads the same untouched data

### Requirement: A missing provider credential fails step 2 visibly

When the credential of the provider of the active version is missing, the step 2 job SHALL fail
without retries and the invoice SHALL be in `IN_REVIEW` with `EXTENDING_FAILED`. The error SHALL
name the variable and SHALL NOT carry a value. The boot SHALL succeed.

#### Scenario: Missing credential

- **WHEN** the backend runs without the credential and an invoice enters `EXTENDING`
- **THEN** the invoice ends in `IN_REVIEW` with `EXTENDING_FAILED` and the trace names the variable
