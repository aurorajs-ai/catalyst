## ADDED Requirements

### Requirement: The normalized result carries the confidence of each header, line and tax field

The header, every line and every tax entry of the normalized result SHALL carry a `confidence` object
beside their values, with exactly one key per value field of that entity. The header's confidence SHALL
have a single `supplierAddress` key for the whole supplier address. Each confidence SHALL be a number
from 0 to 1 as the provider gave it, or `null` when the provider gave none for that field. A field whose
value is `null` because the provider did not read it SHALL have a `null` confidence. A confidence SHALL
NOT be rounded, defaulted or invented by the port or the adapter. The confidence of the classification
and of the extra fields SHALL keep their current convention (a missing provider confidence is `0`).

#### Scenario: Each header field carries its own confidence

- **WHEN** the Azure provider returns the header fields each with a different confidence
- **THEN** each key of the header's confidence holds exactly the confidence of the provider field its
  value came from, unrounded

#### Scenario: Each line and each tax entry carries its own confidence

- **WHEN** the Azure provider returns two lines and two tax entries whose fields carry distinct
  confidences
- **THEN** each line's and each tax entry's confidence holds, per key, the confidence of the provider
  field read for that value

#### Scenario: A field the provider did not read has a null confidence

- **WHEN** the provider returns no supplier tax id and a line without unit price
- **THEN** the header's confidence for the supplier tax id is `null` and that line's confidence for the
  unit price is `null`
- **AND** every other confidence still holds the provider's value

#### Scenario: A provider field without confidence gives null, not zero

- **WHEN** the provider returns an invoice number with content but no confidence
- **THEN** the header's confidence for the invoice number is `null`

#### Scenario: The supplier address has one confidence for all its parts

- **WHEN** the Azure provider returns `VendorAddress` at confidence 0.77
- **THEN** the header's confidence for the supplier address is 0.77
- **AND** when the provider returns no `VendorAddress`, that confidence is `null`

#### Scenario: The currency confidence follows the source actually used

- **WHEN** the Azure provider returns no `CurrencyCode` and the currency is taken from the currency of
  `InvoiceTotal`, read at confidence 0.88
- **THEN** the header's confidence for the currency code is 0.88

#### Scenario: A value the provider never sends has a null confidence

- **WHEN** the Azure provider returns a tax entry with rate and amount
- **THEN** that tax entry's confidence for the taxable amount is `null`, because Azure never sends a
  taxable base

#### Scenario: Classification and extra fields keep their convention

- **WHEN** an extra field with content comes back with no confidence
- **THEN** the extra field is returned with confidence `0`, as before
- **AND** the classification confidence is computed as before
