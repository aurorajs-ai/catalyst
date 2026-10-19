## ADDED Requirements

### Requirement: The snapshot carries the OCR extra fields with their confidence

The `extractedData` snapshot written by the extraction SHALL carry `extraFields`. It is the list of the
extra fields the OCR returned, each with `name` (the custom field key), `value` as read and
`confidence` as given by the provider (extends BR-BPP-PURCHASE-INVOICE-HEADER-023). It SHALL be written
in the same transaction that creates the invoice, and human review SHALL never write it. When step 2
replaces a header custom field value, the matching entry SHALL hold the new value with a null
confidence, and an entry SHALL be added when step 1 had none. An invoice whose snapshot has no
`extraFields` SHALL be read as having no step 1 value for any custom field. Every existing reader of
`extractedData` SHALL keep reading the same values.

#### Scenario: Extraction stores the extra fields

- **WHEN** the OCR returns the extra field `agencyCode` with value `MAD01` and confidence 0.42
- **THEN** `extractedData.extraFields` holds `{ name: 'agencyCode', value: 'MAD01', confidence: 0.42 }`

#### Scenario: No extra fields

- **WHEN** the OCR returns no extra field
- **THEN** `extractedData.extraFields` is an empty list

#### Scenario: Older snapshot

- **WHEN** step 2 reads an invoice whose snapshot predates `extraFields`
- **THEN** every custom field counts as having no step 1 value

#### Scenario: Review does not change the extra fields

- **WHEN** a reviewer saves the invoice with a corrected custom field
- **THEN** `extractedData.extraFields` is unchanged
