## MODIFIED Requirements

### Requirement: Consumers analyze a document through a provider-neutral port

The `business-partner-portal` bounded context SHALL expose an injectable OCR port, published through
its core barrels, that accepts the document bytes, its media type and a list of extra field names
(possibly empty) and returns a normalized result. A consumer SHALL depend only on the port and its
types; it SHALL NOT reference any concrete provider class or any provider SDK type to call it.

#### Scenario: A consumer analyzes a document through the port

- **WHEN** a consumer injects the OCR port and calls it with a PDF, JPG or PNG file and an empty list of
  extra fields
- **THEN** it receives a normalized result with classification, header, lines, taxes, extra fields,
  the reader and the reading as the model answered it
- **AND** the consumer's code imports nothing from the provider adapter submodule nor from the
  provider SDK

## ADDED Requirements

### Requirement: Extra fields are requested by name and returned when they have content

The port SHALL accept a list of extra field names that it knows nothing about (the port has no
concept of any client-specific field). The request SHALL ask the model for exactly those names, and
for none when the list is empty. The result SHALL contain every requested field that came back with
content, each with its name and its text value. A requested field that came back without content, and
an answered name that was not requested, SHALL be omitted. The port SHALL NOT group synonyms and SHALL
NOT limit the number of names.

#### Scenario: No extra fields requested

- **WHEN** a document is analyzed with an empty extra-field list
- **THEN** the request asks for no extra field
- **AND** the result's extra fields are an empty list

#### Scenario: A field with content is returned and an empty one is omitted

- **WHEN** two extra fields are requested and the model answers the first with `MAD01` and the second
  with no value
- **THEN** the result contains only `{ name, value: 'MAD01' }` for the first field

#### Scenario: An unrequested name is dropped

- **WHEN** the model answers an extra field whose name was not requested
- **THEN** the result does not contain it

#### Scenario: More than twenty names are accepted

- **WHEN** a document is analyzed with 21 extra field names
- **THEN** the model is called once with the 21 names

### Requirement: The normalized result carries the model's reading without confidence nor tables

The normalized result SHALL contain:

- a classification with `isInvoice` (boolean), `needsReview` (boolean) and `reviewReason` (the
  model's text, or `null`);
- a header with supplier tax id, supplier name, supplier address, customer tax id, invoice number,
  invoice date, due date, payment terms, currency code, subtotal (taxable base), total tax and total;
  the supplier address carries first address line, second address line, city, postal code, province
  (region) and country, each as the text read, or is `null` as a whole when no supplier address was
  read;
- the lines read, each with description, quantity, unit price, amount and per-line tax rate;
- the tax breakdown read, each entry with its rate, taxable amount and tax amount;
- the extra fields found (see the extra-fields requirement);
- the reader: the model id and the prompt version that produced the reading;
- the reading: the model's parsed answer as an opaque JSON value.

A value that was not read SHALL be `null` in the header, the supplier address, a line or a tax entry —
never a fabricated default such as `0` or an empty string. Dates SHALL be ISO calendar dates
(`YYYY-MM-DD`) with no time zone conversion. Amounts SHALL be plain numbers as read, not rounded by
the port. The country SHALL be returned as read, not converted to any code by the port. No type of the
provider SDK SHALL appear in the result or in any type the port publishes. The result SHALL carry no
confidence and no tables.

#### Scenario: Header, lines and taxes are mapped from a read invoice

- **WHEN** the model reads an invoice with supplier and customer tax ids, number, dates, payment
  terms, currency, subtotal, total tax, total, two lines and a two-rate tax breakdown
- **THEN** the result header, the two lines and the two tax entries carry exactly those values

#### Scenario: A field the model did not read stays null

- **WHEN** the model answers an invoice without a supplier tax id
- **THEN** the header's supplier tax id is `null`
- **AND** every other header value that was read is still present

#### Scenario: A missing supplier address is null

- **WHEN** the model answers no supplier address
- **THEN** the header's supplier address is `null` and every other header value that was read is
  still present

#### Scenario: The reading and the reader travel unchanged

- **WHEN** a document is analyzed
- **THEN** the result carries the model's parsed answer, deep-equal to what the model returned, and
  the reader with the configured model id and the prompt version, so a consumer can persist both as
  the original extraction (see BR-BPP-SUPPLIER-DOCUMENT-005 for its write-once storage, which this
  capability does not perform)

### Requirement: Step 1 reads the document with the Claude model configured in key-value

The adapter SHALL read the model id from the key-value `businessPartnerPortal.documentExtraction.model`
on every call, seeded `claude-haiku-5-5`, and SHALL send the document to the model in one call: a PDF
as a base64 document, a JPEG, PNG or WebP as a base64 image (the media types step 2 accepts), with a structured-output JSON schema,
a high effort and a 32 000-token output limit, streamed until the final message. The prompt version
SHALL be a constant of the code, returned in the reader. A missing, blank or non-text model key, a
document of any other media type, a model refusal, an answer cut by the output limit and an answer
the schema mapping rejects SHALL fail with a provider-neutral error that names its cause and that
retrying cannot fix (see the extraction rule that replaces BR-BPP-SUPPLIER-DOCUMENT-014). A network,
rate-limit or server error of the API SHALL stay retriable (BR-BPP-SUPPLIER-DOCUMENT-007).

#### Scenario: The configured model reads a PDF

- **WHEN** the model key holds `claude-haiku-5-5` and a PDF is analyzed
- **THEN** one streamed call is made to `claude-haiku-5-5` with the PDF as a base64 document, a JSON
  schema output, a high effort and 32 000 maximum tokens
- **AND** the reader holds `claude-haiku-5-5` and the prompt version

#### Scenario: The model key is missing

- **WHEN** the model key has no value
- **THEN** no call is made and the analysis fails with an error retrying cannot fix

#### Scenario: A refused or cut answer

- **WHEN** the model stops with a refusal, or stops because it reached the output limit
- **THEN** the content is not read and the analysis fails with an error retrying cannot fix that names
  the stop reason

#### Scenario: A transient API failure

- **WHEN** the API answers with a rate-limit or a server error
- **THEN** the error is retriable and the extraction job retries it with backoff

### Requirement: The step 1 prompt reads a global discount or commission as a negative line

The step 1 request SHALL instruct the model to read a discount or commission that the invoice deducts
from its total as its own line with a negative amount and the tax rate that applies to it, and never as
a header discount. The tax breakdown SHALL come from the printed tax summary; when that summary leaves
out a deducted commission or discount, the commission's negative base and tax SHALL be added to the
row of its rate, so that the breakdown, the lines and the total agree. When the lines and the summary
disagree for any other reason, the model SHALL keep the printed summary and SHALL set `needsReview`
with the reason. An advance already invoiced and deducted SHALL NOT be read as a discount. The total
SHALL be what the invoice charges, even when the document says it was already paid.

#### Scenario: A commission with its own tax

- **WHEN** an invoice charges 191.21 at 21 % and 30.00 at 0 % and deducts an agency commission of
  21.34 at 21 %
- **THEN** the reading has three lines (191.21, 30.00 and −21.34 with their rates), a subtotal of
  199.87, a total tax of 35.67 and a total of 235.54

#### Scenario: A tax summary that ignores the commission

- **WHEN** the printed tax summary shows the 21 % base before the commission is deducted
- **THEN** the 21 % breakdown row carries the base and tax after the commission, and the subtotal plus
  the total tax equals the total

## REMOVED Requirements

### Requirement: Invoice classification uses the presence of the three key fields

**Reason**: The classification no longer comes from Azure fields and their confidence; the model
answers `isInvoice`, `needsReview` and `reviewReason`, and the consumer's code check decides the
doubt (doc-15 decision 2).
**Migration**: The consumer classifies with the doubt check of the supplier-document extraction; no
caller reads a classification confidence any more.

### Requirement: More than twenty extra fields is rejected before calling the provider

**Reason**: The limit was an Azure constraint; the model reads any number of names in one call
(doc-15 decision 1).
**Migration**: None; callers already pass every active definition.

### Requirement: The normalized result carries the confidence of each header, line and tax field

**Reason**: Per-field confidence did not separate good reads from bad ones and is removed with its
thresholds (doc-15 decision 2).
**Migration**: Readers of the result read only the values; the doubt check replaces every confidence
threshold.

### Requirement: The normalized result is provider-neutral and complete

**Reason**: The result was shaped on Azure (field confidences, tables, raw provider response); step 1 now returns the model's reading (doc-15 decisions 1 and 2). Replaced by "The normalized result carries the model's reading without confidence nor tables".
**Migration**: Consumers read the same header, line and tax values; `tables` and the provider response are gone, and `ocrData` stores the reader and the reading.

### Requirement: Extra fields are requested generically and returned when they have content

**Reason**: The paid-feature and confidence rules were Azure-specific (doc-15 decisions 1 and 2). Replaced by "Extra fields are requested by name and returned when they have content".
**Migration**: Consumers read `{ name, value }` with no confidence.
