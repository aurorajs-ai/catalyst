# business-partner-portal-invoice-agents Specification

## Purpose
Defines the agents that read supplier invoices, and what the portal sends to them, stores from them
and erases with an invoice.

## Requirements

### Requirement: Three agents read an invoice

The portal SHALL declare three agents: `invoice-step-one` (first reading), `invoice-fields` (profile
fields) and `invoice-review` (profile fields and doubt review). The step 2 job SHALL run
`invoice-review` when a doubt review is needed and `invoice-fields` otherwise, never both in one
attempt (extends BR-BPP-PURCHASE-INVOICE-HEADER-080).

#### Scenario: A doubtful invoice with profile fields

- **WHEN** an unresolved doubtful invoice has two profile fields to read
- **THEN** one run of `invoice-review` reads both fields and reviews the doubt

#### Scenario: An invoice without doubt

- **WHEN** an invoice without doubt has one profile field to read
- **THEN** one run of `invoice-fields` reads it

### Requirement: The first versions keep the current reading

Version `1.0` of each invoice agent SHALL send the same system prompt, message text, schema, effort
and maximum tokens as the code it replaces.

#### Scenario: The same request

- **WHEN** the same invoice data is sent through the replaced code and through version `1.0`
- **THEN** both provider requests are equal

### Requirement: The dictionary and the profiles stay in the portal

The portal SHALL compute the effective profile and send it as input values. The agent SHALL NOT hold
dictionary or profile data (BR-BPP-PARTNER-EXTRACTION-FIELD-001).

#### Scenario: A supplier context

- **WHEN** a supplier profile has a context for `locator`
- **THEN** the message carries that context and the agent version does not change

### Requirement: Each reading names its version and its run

Each entry of `extractedData.readings` SHALL hold the agent, the version that ran and the run id,
beside the model that answered (extends BR-BPP-PURCHASE-INVOICE-HEADER-069). An older entry SHALL
still be readable.

#### Scenario: An invoice read before this change

- **WHEN** a person opens an invoice whose reading has only a prompt version
- **THEN** the invoice opens and keeps that reading

### Requirement: An encrypted field is read once and stored only encrypted

Step 1 SHALL request every active custom field, ENCRYPTED ones included, and their values SHALL be
stored only encrypted: no run record, battery result, difference, test case, snapshot or `ocrData`
SHALL hold them (BR-BPP-PURCHASE-INVOICE-HEADER-068). Step 2 SHALL NOT request an ENCRYPTED field;
it SHALL stay `NOT_FOUND` and count as asked.

A battery therefore does not measure how a version reads these fields.

#### Scenario: A misspelled name

- **WHEN** the model returns an extra field whose name is not that of an active plain definition
- **THEN** its value is stored in none of those places

#### Scenario: Step 1 reads it

- **WHEN** an invoice with an ENCRYPTED header field is extracted
- **THEN** the request names the field and its value is stored encrypted

#### Scenario: Records of the run

- **WHEN** the run of that invoice is recorded and a battery runs a test case made of it
- **THEN** the run record and the battery results have no entry for that field

#### Scenario: Differences and test cases

- **WHEN** accepted values or expected values name an ENCRYPTED field
- **THEN** no difference and no test case holds it

#### Scenario: Snapshot and `ocrData`

- **WHEN** the model reads an ENCRYPTED field of a header or a position definition
- **THEN** neither `extractedData.extraFields` nor `ocrData` has its entry

#### Scenario: Step 2

- **WHEN** the only profile field left to read is ENCRYPTED and there is no doubt review
- **THEN** no model is called, the outcome is `NOT_FOUND` and a later reprocess does not ask again

### Requirement: An approved invoice sends its final values

When an invoice enters `APPROVED`, the portal SHALL send the final values of each run in its
readings after the transition commits. A failure SHALL be logged and SHALL NOT change the invoice.

#### Scenario: A reviewer corrected the date

- **WHEN** a reviewer corrected the invoice date and the invoice is approved
- **THEN** the run that read the date has one pending difference

#### Scenario: Sending the values fails

- **WHEN** the final values cannot be stored
- **THEN** the invoice stays in `APPROVED` and its sending continues

### Requirement: Deleting an invoice erases its agent data

Deleting an invoice SHALL erase the content of its agent runs and delete their corrections and the
test cases made from them, in the same transaction (extends BR-BPP-PURCHASE-INVOICE-HEADER-090).
The runs of an invoice are all those that read its document, failed ones included. Deleting a
supplier document that is not linked to an invoice SHALL erase its runs in the same way.

#### Scenario: An invoice with a test case

- **WHEN** a person deletes an invoice that gave one test case
- **THEN** the invoice and that case no longer exist, and its runs keep only their figures

#### Scenario: A document that is not an invoice

- **WHEN** a person deletes a supplier document that step 1 classified as not an invoice
- **THEN** the run that read it keeps only its figures

### Requirement: A missing provider credential fails step 1 visibly

When the credential of the provider of the active version is missing, the step 1 job SHALL fail
without retries, the document SHALL be in `ERROR` and the error SHALL name the variable without its
value.

#### Scenario: Missing credential

- **WHEN** a document enters extraction and the credential is not configured
- **THEN** the document is in `ERROR` with a message that names the variable

### Requirement: A call the provider refuses fails like a missing credential

When the provider rejects the credential, cannot use the model of the active version or rejects the
request, the job SHALL fail without retries, with the same final states as a missing credential: in
step 1 the document SHALL be in `ERROR`, and in step 2 the invoice SHALL be in `IN_REVIEW` with
`EXTENDING_FAILED`.

#### Scenario: Rejected credential in step 1

- **WHEN** a document enters extraction and the provider rejects the credential
- **THEN** the document is in `ERROR` and there is no retry

#### Scenario: Unusable model in step 2

- **WHEN** an invoice enters `EXTENDING` and the provider cannot use the model of the active version
- **THEN** the invoice is in `IN_REVIEW` with `EXTENDING_FAILED` and there is no retry

### Requirement: A reached limit fails the reading visibly

When the token limit of an invoice agent is reached, the job SHALL fail without retries and the
error SHALL say that the agent reached its monthly limit. In step 1 the document SHALL be in
`ERROR`. In step 2 the invoice SHALL be in `IN_REVIEW` with `EXTENDING_FAILED`. A person SHALL be
able to process it again with the existing actions.

#### Scenario: Step 1 reaches the limit

- **WHEN** a document enters extraction and `invoice-step-one` has reached its limit
- **THEN** the document is in `ERROR`, the message names the limit and there is no retry

#### Scenario: Step 2 reaches the limit

- **WHEN** an invoice enters `EXTENDING` and its agent has reached its limit
- **THEN** the invoice is in `IN_REVIEW` with `EXTENDING_FAILED` and the trace names the limit

#### Scenario: The limit is raised

- **WHEN** a person raises the limit and processes the document again
- **THEN** the document is read
