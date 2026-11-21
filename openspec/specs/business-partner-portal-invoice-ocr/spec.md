# business-partner-portal-invoice-ocr Specification

## Purpose

Gives the supplier portal a provider-neutral way to read a received document: a consumer passes the
file and a list of extra fields and receives a normalized invoice extraction, with no knowledge of the
OCR provider behind it.

## Requirements

### Requirement: Consumers analyze a document through a provider-neutral port

The `business-partner-portal` bounded context SHALL expose an injectable OCR port, published through
its core barrels, that accepts the document bytes and a list of extra field names (possibly empty) and
returns a normalized result. A consumer SHALL depend only on the port and its types; it SHALL NOT
reference any concrete provider class or any provider SDK type to call it.

#### Scenario: A consumer analyzes a document through the port

- **WHEN** a consumer injects the OCR port and calls it with a PDF, JPG or PNG file and an empty list of
  extra fields
- **THEN** it receives a normalized result with classification, header, lines, taxes, extra fields,
  tables and the original provider response
- **AND** the consumer's code imports nothing from the provider adapter submodule nor from the
  provider SDK

### Requirement: The normalized result is provider-neutral and complete

The normalized result SHALL contain:

- a classification with `isInvoice` (boolean) and `confidence` (a number from 0 to 1);
- a header with supplier tax id, supplier name, supplier address, customer tax id, invoice number,
  invoice date, due date, payment terms, currency code, subtotal (taxable base), total tax and total;
  the supplier address carries first address line, second address line, city, postal code, province
  (region) and country, each as the text read, or is `null` as a whole when the provider read no
  supplier address;
- the lines read, each with description, quantity, unit price, amount and per-line tax rate;
- the tax breakdown read, each entry with its rate, taxable amount and tax amount;
- the extra fields found (see the extra-fields requirement);
- the tables read, each with the page numbers it spans, its column count and its rows of text cells,
  every row flagged as header row or not;
- the full original provider response as an opaque JSON value.

A value the provider did not read SHALL be `null` in the header, the supplier address, a line or a
tax entry — never a fabricated default such as `0` or an empty string. Dates SHALL be ISO calendar
dates (`YYYY-MM-DD`) with no time zone conversion. Amounts SHALL be plain numbers as read, not rounded
by the port. The country SHALL be returned as read, not converted to any code by the port. No type of
the provider SDK SHALL appear in the result or in any type the port publishes.

#### Scenario: Header, lines and taxes are mapped from a read invoice

- **WHEN** the provider reads an invoice with supplier and customer tax ids, number, dates, payment
  terms, currency, subtotal, total tax, total, two lines and a two-rate tax breakdown
- **THEN** the result header, the two lines and the two tax entries carry exactly those values

#### Scenario: A field the provider did not read stays null

- **WHEN** the provider reads an invoice without a supplier tax id
- **THEN** the header's supplier tax id is `null`
- **AND** every other header value that was read is still present

#### Scenario: The supplier address is mapped from the provider's address value

- **WHEN** the Azure provider returns `VendorAddress` with a street address, a unit, a postal code, a
  city, a state and a country/region
- **THEN** the header's supplier address carries the street address as first line, the unit as second
  line, and the postal code, city, state (as province) and country/region as read

#### Scenario: A missing supplier address is null

- **WHEN** the provider returns no `VendorAddress`
- **THEN** the header's supplier address is `null` and every other header value that was read is
  still present

#### Scenario: The original response travels unchanged

- **WHEN** a document is analyzed
- **THEN** the result carries the complete provider response, deep-equal to what the provider
  returned, so a consumer can persist it as the original extraction (see BR-BPP-SUPPLIER-DOCUMENT-040
  for its storage, read-only on the API and written only by the extraction pipeline, which this capability does not perform)

#### Scenario: A table spanning two pages is returned in neutral form

- **WHEN** the provider reads a table that starts on page 1 and continues on page 2
- **THEN** the result contains that table with page numbers 1 and 2, its column count, and one row
  per table row with the text of each cell in column order
- **AND** the rows that the provider marks as column headers are flagged as header rows

### Requirement: Invoice classification uses the presence of the three key fields

With the Azure provider, a document SHALL be classified as an invoice when the provider result carries
`InvoiceId`, `InvoiceTotal` and `InvoiceDate` with content. The classification confidence SHALL be
the minimum of the confidences of those three fields, and `0` when any of them is absent. The
document-level type and confidence reported by the provider SHALL NOT be used to classify. The adapter
SHALL NOT apply any discard or review threshold: it only computes `isInvoice` and `confidence`, and the
thresholds belong to the consumer.

#### Scenario: An invoice with the three fields is classified with the minimum confidence

- **WHEN** the provider returns `InvoiceId` at 0.95, `InvoiceTotal` at 0.81 and `InvoiceDate` at 0.93
- **THEN** the classification is `isInvoice: true` with confidence 0.81

#### Scenario: A non-invoice reported as an invoice by the provider is not classified as one

- **WHEN** the provider returns one document of type `invoice` with document confidence 1 and none of
  the three fields
- **THEN** the classification is `isInvoice: false` with confidence 0

#### Scenario: A missing invoice date makes the confidence zero

- **WHEN** the provider returns `InvoiceId` and `InvoiceTotal` but no `InvoiceDate`
- **THEN** the classification is `isInvoice: false` with confidence 0

#### Scenario: A low-confidence invoice is still classified without a threshold

- **WHEN** the provider returns the three fields with a minimum confidence of 0.35
- **THEN** the classification is `isInvoice: true` with confidence 0.35

### Requirement: Extra fields are requested generically and returned when they have content

The port SHALL accept a list of extra field names that it knows nothing about (the port has no
concept of any client-specific field). When the list is empty, the Azure adapter SHALL NOT request the
paid extra-field feature. When the list is not empty, the adapter SHALL request those fields and the
result SHALL contain every requested field that came back with content, each with its name, its text
value and its confidence. A requested field that came back without content SHALL be omitted. The port
SHALL NOT apply a confidence threshold to extra fields and SHALL NOT group synonyms; a value returned
with low confidence SHALL still be included.

#### Scenario: No extra fields means no paid feature

- **WHEN** a document is analyzed with an empty extra-field list
- **THEN** the provider request does not ask for the extra-field feature
- **AND** the result's extra fields are an empty list

#### Scenario: A field with content is returned and an empty one is omitted

- **WHEN** two extra fields are requested and the provider returns the first with content at 0.96 and
  the second with no content and confidence 0
- **THEN** the result contains only the first field, with its value and confidence 0.96

#### Scenario: A low-confidence value is returned as is

- **WHEN** an extra field comes back with content at confidence 0.31
- **THEN** the result contains that field with confidence 0.31

### Requirement: More than twenty extra fields is rejected before calling the provider

The Azure adapter SHALL reject a request with more than 20 extra field names with an error that
states the limit and the number requested, and SHALL NOT call the provider in that case. It SHALL NOT
split the list into several provider calls.

#### Scenario: Twenty-one extra fields fail without a provider call

- **WHEN** a document is analyzed with 21 extra field names
- **THEN** the call fails with an error naming the limit of 20 and the 21 requested
- **AND** no request is sent to the provider

#### Scenario: Exactly twenty extra fields are accepted

- **WHEN** a document is analyzed with 20 extra field names
- **THEN** the provider is called once with those 20 fields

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
