# business-partner-portal-purchase-invoice-extraction-step-two Specification

## Purpose
The optional second extraction step of a purchase invoice. Once the supplier is identified, a model reads the fields of the effective extraction profile and the low-confidence fields, with the context of each one. The step then reconciles its answer with step 1 and marks the discrepancies.

## Requirements

### Requirement: Step 2 is a portal port with an Anthropic adapter and an empty adapter

The portal SHALL define its own step 2 port with two adapters. The Anthropic adapter reads the requested fields with structured output (a JSON schema answer). The empty adapter answers no field, so every step 1 value stays as it is. Exactly one adapter SHALL be bound, in the business-partner-portal composition point, by code and without any environment switch. The core of the bounded context SHALL NOT load the Anthropic SDK through its barrels.

#### Scenario: Empty adapter wired

- **WHEN** a project binds the empty adapter and an invoice runs step 2
- **THEN** no field is replaced, every requested field is traced with outcome `NOT_FOUND`, and the
  pipeline resumes

#### Scenario: Core barrels stay SDK-free

- **WHEN** the business-partner-portal core barrels are imported with the Anthropic SDK made to throw
  on load
- **THEN** the import succeeds

### Requirement: The Anthropic API key is a secret read fail-closed

While the Anthropic adapter is bound, `ANTHROPIC_API_KEY` SHALL be read from the environment, which is the SOPS-encrypted `.env`. If it is missing or blank, the backend SHALL fail to boot with a message that names the variable and never carries a value. The key SHALL NOT be stored in key-value, logged, traced or sent anywhere but to the Anthropic API.

#### Scenario: Missing key

- **WHEN** the backend boots with the Anthropic adapter bound and no `ANTHROPIC_API_KEY`
- **THEN** boot fails with an error that names `ANTHROPIC_API_KEY` and contains no secret value

#### Scenario: Empty adapter needs no key

- **WHEN** the backend boots with the empty adapter bound and no `ANTHROPIC_API_KEY`
- **THEN** boot succeeds

### Requirement: Step 2 runs only on the first pass and only when needed

Step 2 SHALL be decided only in an identification run with origin `IDENTIFICATION`, after the supplier-identification rules and before the business rules. Step 2 is needed when either of these holds:

- the effective extraction profile of the invoice (BR-BPP-PARTNER-EXTRACTION-FIELD-001) has at least one field, required or not;
- a dictionary field with a value has a step 1 confidence below the key-value threshold `businessPartnerPortal.extractionStepTwo.confidenceThreshold`.

Only dictionary fields count for the low-confidence trigger: the fixed header and line fields from the `extractedData` confidences, and the header custom fields from `extractedData.extraFields`. A null threshold SHALL disable the low-confidence trigger and leave the profile trigger working. With no supplier, the profile SHALL still be computed from the global and legal-entity levels. A run with any other origin SHALL never call the model.

#### Scenario: Profile with a field

- **WHEN** a first-pass invoice has an effective profile with one optional field and no low-confidence
  field
- **THEN** step 2 is needed

#### Scenario: Low confidence only

- **WHEN** the profile is empty, the threshold is 0.8 and the step 1 confidence of `invoiceDate` is 0.6
  with a value
- **THEN** step 2 is needed and `invoiceDate` is requested with its dictionary context only

#### Scenario: Nothing to read

- **WHEN** the profile is empty and every dictionary field with a value has a confidence at or above the
  threshold, or the threshold is null
- **THEN** step 2 is not needed and the pipeline goes on without pausing

#### Scenario: A low-confidence field outside the dictionary

- **WHEN** only a tax breakdown amount has a confidence below the threshold
- **THEN** step 2 is not needed, because the field has no dictionary entry

#### Scenario: Re-identification never calls the model

- **WHEN** a reviewer moves an invoice to `EXTRACTED` and its profile has fields
- **THEN** identification runs without step 2

#### Scenario: No supplier

- **WHEN** a first-pass invoice has no supplier and its legal entity template declares a field
- **THEN** step 2 is needed and the field is requested with the legal entity level row

### Requirement: The first pass pauses in EXTENSION_IN_PROGRESS and resumes from the recorded outcome

When step 2 is needed, the pipeline SHALL record an `EXTRACTION_STEP_TWO_REQUESTED` trace and move the invoice from `EXTRACTED` to `EXTENSION_IN_PROGRESS` (ENTRY category) in one transaction, and then stop. The trace detail holds the resolve outcome, whether an identification rule associated the supplier, and the reasons (profile fields and low-confidence fields). After that commit, entering `EXTENSION_IN_PROGRESS` SHALL enqueue one step 2 job whose payload is only the invoice id. After a successful step 2, the invoice SHALL move back to `EXTRACTED` and the pipeline SHALL resume from the latest `EXTRACTION_STEP_TWO_REQUESTED` trace: required-fields check, business rules, verdict, duplicate check and tax validation. It SHALL run no second resolve and no second identification-rules evaluation.

#### Scenario: Pause

- **WHEN** step 2 is needed on the first pass
- **THEN** the invoice is in `EXTENSION_IN_PROGRESS` with an `EXTRACTION_STEP_TWO_REQUESTED` trace, no
  business rule has run, and one job with only the invoice id is queued after the commit

#### Scenario: Resume keeps the verdict input

- **WHEN** a PORTAL-channel invoice whose read CIF differs from the channel supplier completes step 2
- **THEN** the verdict still records `SUPPLIER_TIN_MISMATCH` and sends its notice, although the copy
  already overwrote the CIF

#### Scenario: Resume after a rule association

- **WHEN** an identification rule associated the supplier before the pause
- **THEN** after step 2 the verdict receives the supplier as `ASSIGNED_BY_RULE` and the identification
  rules are not evaluated again

#### Scenario: A failed enqueue is visible

- **WHEN** the job cannot be enqueued after the invoice entered `EXTENSION_IN_PROGRESS`
- **THEN** the failure is traced as `EXTRACTION_HANDLER_ERROR` and the invoice moves to
  `EXTENSION_FAILED`, where reprocessing is offered

### Requirement: The job builds its prompt from persisted data on every attempt

On every attempt, the step 2 job SHALL build its request from persisted data: the original document, `extractedData`, the current header and positions, and the effective profile. Nothing SHALL come from the memory of the run that enqueued it. For each requested field, the request SHALL carry its scope and code, the dictionary context, the effective profile context and the admitted values when there are any. Line fields SHALL be asked per stored position, identified by its `positionNumber`.

#### Scenario: Context per field

- **WHEN** the supplier profile declares `locator` (LINE) with a context and two admitted values, and
  the dictionary has its own context
- **THEN** the request carries, for `locator`, the dictionary context, the supplier context and both
  admitted values

#### Scenario: Reprocess uses current data

- **WHEN** an invoice is reprocessed after a reviewer edited a line
- **THEN** the request lists the line as it is stored now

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

### Requirement: A rejected custom-field write sends the invoice to review

Step 2 SHALL write the replaced columns, the replaced custom values, the snapshot, its trace and the move to `EXTRACTED` in one transaction: the writes run inside the transaction of the move, so a failure of either leaves the other undone and a retry starts from untouched data. When the custom-field value store rejects the write with a validation error (a required definition left empty, a value of the wrong type, an unknown key), the job SHALL NOT retry and SHALL NOT move the invoice to `EXTENSION_FAILED`. It SHALL record an `EXTRACTION_HANDLER_ERROR` trace with the step `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES` and the reason, move the invoice to `IN_REVIEW` and stop the pipeline, so no required check, business rule or verdict runs. The trace commits with the first move (to `EXTRACTED`); a failure of that move SHALL surface and be retried, while a failure of the second move (to `IN_REVIEW`) SHALL be logged, because a retry does not handle an invoice in `EXTRACTED`. Nothing of the rejected write SHALL be kept, and no `EXTRACTION_STEP_TWO_FIELDS_READ` trace SHALL claim it. A database, network or server error SHALL stay retriable.

#### Scenario: A required custom field of another definition is empty

- **WHEN** step 2 replaces `invoiceDate` and fills `agencyCode`, and the value store rejects the write because another required custom field is empty
- **THEN** `invoiceDate` keeps its previous value, no `EXTRACTION_STEP_TWO_FIELDS_READ` trace exists, an `EXTRACTION_HANDLER_ERROR` trace names the step and the reason, the invoice is in `IN_REVIEW`, and the job is not retried

#### Scenario: A database failure during the write

- **WHEN** the write fails with a database error
- **THEN** nothing is kept, the invoice stays in `EXTENSION_IN_PROGRESS` and the job is retried with backoff

#### Scenario: The move fails after the writes ran

- **WHEN** the move to `EXTRACTED` is rejected after the step 2 writes were issued
- **THEN** the writes roll back with it, the invoice stays in `EXTENSION_IN_PROGRESS`, and the retry reads the same untouched data

#### Scenario: The pipeline resume fails

- **WHEN** the step 2 data and the move to `EXTRACTED` are committed and the pipeline resume then throws
- **THEN** an `EXTRACTION_HANDLER_ERROR` trace with the step `EXTRACTION_STEP_TWO_RESUME` and the reason is written together with the move to `IN_REVIEW`, and the job completes without a retry

### Requirement: Every step 2 run leaves one trace of the fields it read

A successful step 2 run SHALL record one `EXTRACTION_STEP_TWO_FIELDS_READ` trace in the transaction that writes its values. It holds one entry per requested field and position: scope, origin, code, `positionId` for a line field, `stepOneValue`, `stepOneConfidence`, `stepTwoValue`, outcome (`REPLACED`, `KEPT_HUMAN_CORRECTION`, `NOT_FOUND` or `EQUAL`) and `isDiscrepant`. It also lists the dropped line answers. The latest trace of this type SHALL be the source of the per-field discrepancy.

#### Scenario: One trace per run

- **WHEN** step 2 reads three header fields and one line field over two positions
- **THEN** one `EXTRACTION_STEP_TWO_FIELDS_READ` trace holds five entries with their values and outcomes

### Requirement: Step 2 has a batch mode that defers the job without a failure

The Anthropic adapter SHALL read the model and the batch mode from key-value on every attempt. In batch mode it SHALL submit a Message Batch and return a pending reference. The job SHALL then keep that reference, defer itself without recording a failure or consuming an attempt as failed, and collect the result on a later pass. A pending poll SHALL collect before it builds any context. A batch that ends without a usable result SHALL be a failure of that attempt, and the job SHALL drop the reference first, so the next attempt submits again instead of collecting the same ended batch. A missing or invalid model key SHALL fail the job without retries.

#### Scenario: Pending batch

- **WHEN** batch mode is on and the batch is still processing
- **THEN** the job is delayed, no failure is recorded, and the invoice stays in `EXTENSION_IN_PROGRESS`

#### Scenario: A pending poll builds no context

- **WHEN** a pass finds the batch still processing
- **THEN** the context (document, profile, definitions, current values) is not built

#### Scenario: Batch ended without a usable result

- **WHEN** a pass finds the batch `expired`, `canceled` or `errored`, or an answer the mapper rejects
- **THEN** the job data loses its reference, the attempt fails, and the next attempt submits a new request

#### Scenario: Batch ended

- **WHEN** a later pass finds the batch ended with a result
- **THEN** the result is reconciled as in direct mode and the pipeline resumes

#### Scenario: Missing model

- **WHEN** the model key has no value
- **THEN** the job fails at once without retries and the invoice moves to `EXTENSION_FAILED`

### Requirement: Exhausted attempts lead to EXTENSION_FAILED with two exclusive exits

A failure of the model call SHALL be retried with exponential backoff. The number of attempts and the delay are configured by environment variables. When the attempts run out, or on a failure retrying cannot fix, the failure SHALL be traced as `EXTRACTION_HANDLER_ERROR` with step `EXTRACTION_STEP_TWO`. The invoice SHALL then move to `EXTENSION_FAILED`, a REVIEW-category state, which sends the `INVOICE_IN_REVIEW` notice. Two manual, role-gated exits SHALL leave it. Reprocess (`EXTENSION_FAILED` → `EXTENSION_IN_PROGRESS`) enqueues the job again and repeats only step 2, never the OCR. Return (`EXTENSION_FAILED` → `EXTRACTED`) re-identifies like the return from `IN_REVIEW`.

#### Scenario: Retry then succeed

- **WHEN** the first model call fails and the second succeeds
- **THEN** the invoice resumes the pipeline and no failure trace is written

#### Scenario: Attempts exhausted

- **WHEN** every attempt fails
- **THEN** an `EXTRACTION_HANDLER_ERROR` trace with step `EXTRACTION_STEP_TWO` is written and the invoice
  is in `EXTENSION_FAILED`

#### Scenario: Reprocess

- **WHEN** an authorized user moves an `EXTENSION_FAILED` invoice to `EXTENSION_IN_PROGRESS`
- **THEN** a new job runs only step 2 and, on success, the pipeline resumes from the recorded outcome

#### Scenario: Correct and return

- **WHEN** an authorized user moves an `EXTENSION_FAILED` invoice to `EXTRACTED`
- **THEN** identification runs with origin `RE_IDENTIFICATION` and step 2 does not run

### Requirement: The two states and their transitions exist on new and existing databases

The invoice state machine SHALL hold `EXTENSION_IN_PROGRESS` (ENTRY) and `EXTENSION_FAILED` (REVIEW), with these transitions, all without roles (BR-AUTOMATION-STATE-MACHINE-003):

- automatic: `EXTRACTED` → `EXTENSION_IN_PROGRESS`, `EXTENSION_IN_PROGRESS` → `EXTRACTED` and `EXTENSION_IN_PROGRESS` → `EXTENSION_FAILED`;
- manual: `EXTENSION_FAILED` → `EXTENSION_IN_PROGRESS` and `EXTENSION_FAILED` → `EXTRACTED`.

A new machine SHALL get them from the initial configuration. An existing machine SHALL get them from a data migration (BR-AUTOMATION-STATE-MACHINE-005), which leaves any state or transition the client already has untouched.

#### Scenario: Existing database

- **WHEN** the migration runs on a database whose invoice machine exists without the two states
- **THEN** both states and the five transitions exist afterwards, and running it on a machine that
  already has them changes nothing
