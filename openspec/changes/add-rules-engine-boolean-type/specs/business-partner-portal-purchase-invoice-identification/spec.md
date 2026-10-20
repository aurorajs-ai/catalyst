## MODIFIED Requirements

### Requirement: The business table publishes the header and line custom fields by their key

At boot, the business entity SHALL declare one field per active custom-field definition of the
purchase invoice header, with code `CF_<key>`, and one line field per active custom-field definition
of the purchase invoice line, with code `LINE_CF_<key>`. The key SHALL be used exactly as the
definition stores it, with no case change or other normalisation, so two keys that differ only in
case are two fields. Both SHALL map the definition type the same way: `TEXT` and `DATE` as `TEXT`,
`BOOLEAN` as `BOOLEAN` (the stored value as `true` or `false`), `NUMBER` as `NUMBER` (the stored value
as a number), `SELECT` as `OPTIONS` over the definition's active options, compared by option code;
`MULTISELECT` and `ENCRYPTED` SHALL register no value field. The label SHALL be the English text of the
definition label, else the first available, else the key. A header field SHALL resolve the persisted
value of the invoice, null without one. A line field SHALL resolve, through the evaluation's options, a
list with one value per stored position of the invoice in ascending position number, null for a
position without value; a condition on it holds when some position holds
(BR-AUTOMATION-RULES-ENGINE-018). A definition created or associated after boot SHALL appear only after
a restart, because the registration runs once per process. A rule saved while a `BOOLEAN` definition
was published as `TEXT` (`CF_<key> EQUALS true` or `EQUALS false`) SHALL give the same result once the
field is `BOOLEAN`, with no change to the stored rule.

#### Scenario: Header custom field code is the key

- **WHEN** the application boots with an active header definition of key `agencyCode` and type `TEXT`
- **THEN** the business entity has a `TEXT` field `CF_agencyCode`, and no field named after the definition id

#### Scenario: BOOLEAN custom fields are BOOLEAN fields

- **WHEN** the application boots with an active header definition `isExpress` and an active line
  definition `isGift`, both of type `BOOLEAN`
- **THEN** the business entity declares `CF_isExpress` as a `BOOLEAN` field and `LINE_CF_isGift` as a
  `BOOLEAN` line field, neither with options

#### Scenario: A rule stored on the TEXT field keeps its result

- **WHEN** a rule `CF_isExpress EQUALS true` was saved while the field was `TEXT`, the application
  reboots with the field as `BOOLEAN`, and an invoice stores `isExpress` as `true`
- **THEN** the condition holds, as it did before
- **AND** for an invoice without a value for `isExpress` the condition does not hold, as before

#### Scenario: Line custom field holds one value per position

- **WHEN** an invoice has three positions whose line custom field `locator` holds `A1`, nothing and `B2`
- **THEN** the fact of `LINE_CF_locator` is `["A1", null, "B2"]` in position-number order, and a rule
  `LINE_CF_locator EQUALS B2` holds

#### Scenario: Keys that differ only in case stay apart

- **WHEN** two active line definitions have keys `Locator` and `locator`
- **THEN** the business entity declares both `LINE_CF_Locator` and `LINE_CF_locator`

#### Scenario: Line SELECT compares by option code

- **WHEN** a line `SELECT` definition stores option ids per position
- **THEN** the fact of its `LINE_CF_<key>` field is the list of the active option codes, null for a
  position without value or with an inactive option

#### Scenario: Unsupported types register no value field

- **WHEN** an active line or header definition is `MULTISELECT` or `ENCRYPTED`
- **THEN** no `CF_<key>` or `LINE_CF_<key>` field is declared for it

### Requirement: The business table publishes one discrepancy field per dictionary field

At boot, the business entity SHALL declare one discrepancy field, of type `BOOLEAN`, for each field of
the extraction field dictionary (BR-BPP-EXTRACTION-FIELD-001): the seeded FIXED fields and every active
custom-field definition of the header and of the line, whatever its type. The codes SHALL be:

| Dictionary field | Discrepancy code | Field kind |
| ---------------- | ---------------- | ---------- |
| FIXED, HEADER, `supplierInvoiceNumber` | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` (the code in upper snake case) | scalar |
| FIXED, LINE, `quantity` | `DISCREPANCY_LINE_QUANTITY` | line field |
| CUSTOM, HEADER, key `agencyCode` | `DISCREPANCY_CF_agencyCode` (key verbatim) | scalar |
| CUSTOM, LINE, key `locator` | `DISCREPANCY_LINE_CF_locator` (key verbatim) | line field |

A discrepancy field SHALL declare no options; a rule reads `DISCREPANCY_<field> EQUALS true`, which the
editor offers as its yes/no control. A HEADER discrepancy SHALL resolve
`true` when the step 2 read of that field (same scope, origin and code) is marked discrepant
(BR-BPP-PURCHASE-INVOICE-HEADER-027) and `false` otherwise, also when the item carries no reads. A
LINE discrepancy SHALL be a line field that resolves one boolean per position of the invoice, in
ascending position number: `true` for a position whose step 2 read of that field (matched by position)
is marked discrepant, `false` otherwise. The positions SHALL be read from the invoice, as for
`LINE_CF_<key>`, so the list has one entry per line even without reads, and an invoice without
positions resolves an empty list. A discrepancy fact SHALL never be null. Because a line condition
holds when some position holds (BR-AUTOMATION-RULES-ENGINE-018), `EQUALS true` on a line discrepancy
means "some line is discrepant" and `EQUALS false` means "some line is not discrepant". The list of
dictionary fields SHALL come from the same sources the dictionary is built
from, so a field added to the dictionary reaches the engine at the next boot with no code change. A
dictionary field without a rule on its discrepancy SHALL change nothing: the discrepancy only stays
in the trace. A rule saved while the discrepancy fields were `OPTIONS` with the codes `true` and
`false` SHALL give the same result once they are `BOOLEAN`, with no change to the stored rule.

#### Scenario: Every dictionary field has its discrepancy

- **WHEN** the application boots with the 20 seeded FIXED fields, one active header definition
  `agencyCode` and one active line definition `locator`
- **THEN** the business entity declares 22 discrepancy fields, among them
  `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_CF_agencyCode` and
  `DISCREPANCY_LINE_CF_locator`, all of them `BOOLEAN` fields without options, the line ones
  (`DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_LINE_CF_locator`) declared as line fields

#### Scenario: A rule stored on the OPTIONS field keeps its result

- **WHEN** a rule `DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true` was saved while the field was
  `OPTIONS`, the application reboots with the field as `BOOLEAN`, and step 2 marked
  `supplierInvoiceNumber` discrepant
- **THEN** the condition holds in the first business evaluation after step 2, as it did before

#### Scenario: A new custom field appears without a code change

- **WHEN** an operator creates an active line definition `flightNumber` and the application restarts
- **THEN** the business entity declares `LINE_CF_flightNumber` and `DISCREPANCY_LINE_CF_flightNumber`

#### Scenario: A discrepant line position makes the line condition hold

- **WHEN** the first business evaluation after step 2 sees the line field `locator` read on positions 1
  and 2, discrepant only on position 2
- **THEN** the fact of `DISCREPANCY_LINE_CF_locator` is `[false, true]` and
  `DISCREPANCY_LINE_CF_locator EQUALS true` holds

#### Scenario: No discrepant line

- **WHEN** the first business evaluation after step 2 sees the line field `locator` read on positions 1
  and 2, discrepant on none
- **THEN** the fact of `DISCREPANCY_LINE_CF_locator` is `[false, false]` and `EQUALS true` does not hold

#### Scenario: EQUALS false holds per line

- **WHEN** the invoice has three positions and step 2 marked only position 2 discrepant for `locator`
- **THEN** `DISCREPANCY_LINE_CF_locator EQUALS false` holds, because positions 1 and 3 are not discrepant

#### Scenario: No rule, no effect

- **WHEN** step 2 marks the field `locator` discrepant and no business rule uses `DISCREPANCY_LINE_CF_locator`
- **THEN** the invoice state is decided as without the discrepancy, and the discrepancy stays in the
  `EXTRACTION_STEP_TWO_FIELDS_READ` trace

#### Scenario: A rule sends the discrepant invoice to review

- **WHEN** a business rule `DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true` → `MOVE_TO_STATE IN_REVIEW`
  exists and step 2 marked `supplierInvoiceNumber` discrepant
- **THEN** the resumed pipeline moves the invoice to `IN_REVIEW`
