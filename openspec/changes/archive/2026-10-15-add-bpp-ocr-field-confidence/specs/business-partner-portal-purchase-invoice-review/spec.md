## ADDED Requirements

### Requirement: The snapshot carries the read confidence of each extracted field

The `extractedData` snapshot written by the extraction SHALL carry, beside the values of its header,
of every position, of every tax of a position and of every tax breakdown row, a `confidence` object
with one key per value field of that row, in Aurora field names (extends BR-BPP-PURCHASE-INVOICE-HEADER-017).
A value copied from an OCR field SHALL carry that field's confidence unchanged; a value the extraction
computes or deduces instead of copying from the OCR, and a value the OCR did not read, SHALL carry
`null`. Every supplier address column that holds a value SHALL carry the single confidence of the read
supplier address; a supplier address column left `null` SHALL carry `null`.
The rows written to the invoice tables SHALL NOT change, and every existing reader of `extractedData`
SHALL keep reading the same values.

#### Scenario: Extraction stores the confidence with the snapshot

- **WHEN** the extraction creates an invoice from an OCR result whose header, lines and taxes carry
  confidences
- **THEN** `extractedData.header.confidence`, each `extractedData.positions[i].confidence`, each tax
  confidence of a position and each `extractedData.taxBreakdowns[i].confidence` hold, under the Aurora
  field name, the confidence of the OCR field the value was copied from

#### Scenario: A computed value has a null confidence

- **WHEN** a line has quantity and unit price, so the position subtotal is quantity × unit price
- **THEN** the position's confidence for the subtotal is `null`
- **AND** when a line lacks quantity or unit price and the printed amount stands in, the confidence for
  the subtotal is the confidence of the printed amount

#### Scenario: A converted or deduced value has a null confidence

- **WHEN** the line amounts are tax-inclusive and converted to net, or the breakdown percentage and
  base are deduced (BR-BPP-SUPPLIER-DOCUMENT-018, BR-BPP-SUPPLIER-DOCUMENT-016)
- **THEN** the confidence of each converted position total, and of the deduced breakdown percentage and
  base, is `null`
- **AND** the breakdown amount keeps the confidence of the read tax amount

#### Scenario: Fields the extraction does not read have a null confidence

- **WHEN** the extraction creates an invoice
- **THEN** the confidence of the header fields the extraction sets without reading them (such as the
  discount and paid amounts and the legal entity id) is `null`

#### Scenario: The invoice rows and the review readings are unchanged

- **WHEN** the extraction creates an invoice from an OCR result with confidences
- **THEN** the header, position, position tax and breakdown rows written hold the same values as
  before and no confidence
- **AND** the review reads the same read total, read tax ids and read breakdown rows from
  `extractedData` as before
