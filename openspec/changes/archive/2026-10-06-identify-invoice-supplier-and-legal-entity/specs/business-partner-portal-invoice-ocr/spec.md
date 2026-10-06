## MODIFIED Requirements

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
  returned, so a consumer can persist it as the original extraction (see BR-BPP-SUPPLIER-DOCUMENT-005
  for its write-once storage, which this capability does not perform)

#### Scenario: A table spanning two pages is returned in neutral form

- **WHEN** the provider reads a table that starts on page 1 and continues on page 2
- **THEN** the result contains that table with page numbers 1 and 2, its column count, and one row
  per table row with the text of each cell in column order
- **AND** the rows that the provider marks as column headers are flagged as header rows
