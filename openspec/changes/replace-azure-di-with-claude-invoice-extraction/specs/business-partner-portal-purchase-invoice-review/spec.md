## MODIFIED Requirements

### Requirement: The pipeline stores a structured snapshot of what it extracted

The header SHALL have an `extractedData` jsonb column holding `{ header, positions[], taxBreakdowns[],
extraFields[], doubtReasons[], stepTwo }` in Aurora field names, as produced by the extraction mapping,
with no confidence (BR-BPP-PURCHASE-INVOICE-HEADER-017; doc-15 decision 2). `doubtReasons` lists the
reasons of the doubt check, each `{ code, detail }`, empty for an invoice that is not doubtful.
`stepTwo` records the fields a successful step 2 run requested and whether it made the reconciliation;
it is absent until step 2 succeeds once. The extraction SHALL write it with the invoice; a later
pipeline step that corrects an extracted field SHALL update it together with that field. No generic
create or update input and no review input SHALL carry it, so human review never writes it. It SHALL
NOT duplicate the raw `supplier-document.ocrData` (BR-BPP-SUPPLIER-DOCUMENT-005). A snapshot written
before this change keeps its confidence keys; every reader SHALL ignore them.

#### Scenario: Extraction writes the snapshot

- **WHEN** the extraction creates an invoice
- **THEN** its `extractedData` holds the mapped header, positions with their taxes, tax breakdown,
  extra fields and doubt reasons, and no `confidence` key

#### Scenario: Review does not change the snapshot

- **WHEN** a reviewer saves a corrected supplier tin and lines
- **THEN** `extractedData` is unchanged

#### Scenario: An older snapshot is still read

- **WHEN** step 2 or the preview reads an invoice whose snapshot carries confidence keys and no
  `doubtReasons`
- **THEN** the values are read as before, the confidences are ignored and the invoice has no stored
  doubt reason

## ADDED Requirements

### Requirement: The snapshot carries the extra fields read by step 1

The `extractedData` snapshot written by the extraction SHALL carry `extraFields`: the list of the extra
fields step 1 returned, each with `name` (the custom field key) and `value` as read. It SHALL be written
in the same transaction that creates the invoice, and human review SHALL never write it. When step 2
replaces a header custom field value, the matching entry SHALL hold the new value, and an entry SHALL be
added when step 1 had none. An invoice whose snapshot has no `extraFields` SHALL be read as having no
step 1 value for any custom field.

#### Scenario: Extraction stores the extra fields

- **WHEN** step 1 returns the extra field `agencyCode` with value `MAD01`
- **THEN** `extractedData.extraFields` holds `{ name: 'agencyCode', value: 'MAD01' }`

#### Scenario: No extra fields

- **WHEN** step 1 returns no extra field
- **THEN** `extractedData.extraFields` is an empty list

#### Scenario: Older snapshot

- **WHEN** step 2 reads an invoice whose snapshot predates `extraFields`
- **THEN** every custom field counts as having no step 1 value

### Requirement: The preview lists the doubt reasons of an invoice whose doubt is open

The preview SHALL return one `DOUBT_REASON` warning per stored doubt reason while the invoice's doubt is
open (its document is `DOUBTFUL` and `doubtAcceptedAt` is null), each carrying the reason code and its
detail (the model's review reason, or the read subtotal, tax, total and difference). It SHALL return
no `DOUBT_REASON` once the doubt is accepted, and SHALL return no warning based on a confidence
(extends BR-BPP-PURCHASE-INVOICE-HEADER-018).

#### Scenario: Totals that do not reconcile

- **WHEN** the preview runs for a doubtful, not accepted invoice whose stored reason is
  `TOTALS_DO_NOT_RECONCILE` with subtotal 221.21, tax 40.15 and total 235.54
- **THEN** one `DOUBT_REASON` warning carries that code, the three amounts and the difference 25.82

#### Scenario: The doubt was accepted

- **WHEN** the preview runs for an invoice whose `doubtAcceptedAt` is set
- **THEN** no `DOUBT_REASON` warning is returned

### Requirement: The review screen shows the doubt reasons and the step 2 actions

While the invoice holds `DOUBTFUL_DOCUMENT`, the review screen SHALL show a doubt panel, in read-only
and edit mode, with the `DOUBT_REASON` warnings of the preview and, when a reconciliation trace exists,
the actions of the latest `EXTRACTION_STEP_TWO_RECONCILED` trace: field, kind, from and to, the
operation, each evidence fragment, the explanation and the outcome, plus `reconciled` and the
`humanReviewReason`. An action whose outcome is `INVALID_ARITHMETIC` SHALL be marked as not applied
because its arithmetic failed. The screen SHALL compute no amount and SHALL take the reasons only from
the preview. The panel SHALL replace the confidence-based doubtful-field alerts. The screen SHALL NOT
show `ocrConfidenceScore` nor a header discount amount.

#### Scenario: A reconciled doubtful invoice

- **WHEN** the reviewer opens an `IN_REVIEW` invoice holding `DOUBTFUL_DOCUMENT` with a reconciliation
  of two applied actions and one invalid
- **THEN** the panel lists the doubt reasons and the three actions, with the invalid one marked

#### Scenario: A doubtful invoice not reconciled yet

- **WHEN** the invoice holds `DOUBTFUL_DOCUMENT` and has no reconciliation trace
- **THEN** the panel shows the doubt reasons and no action

#### Scenario: Not doubtful

- **WHEN** the invoice does not hold `DOUBTFUL_DOCUMENT`
- **THEN** no doubt panel is shown

## REMOVED Requirements

### Requirement: The snapshot carries the read confidence of each extracted field

**Reason**: Per-field confidence is removed (doc-15 decision 2); it derogates
BR-BPP-PURCHASE-INVOICE-HEADER-023.
**Migration**: New snapshots carry no confidence; old ones keep the keys and every reader ignores them.

### Requirement: The snapshot carries the OCR extra fields with their confidence

**Reason**: Extra fields lose their confidence (doc-15 decision 2); it derogates
BR-BPP-PURCHASE-INVOICE-HEADER-030. Replaced by "The snapshot carries the extra fields read by step 1".
**Migration**: Old entries keep their `confidence` key, which readers ignore.
