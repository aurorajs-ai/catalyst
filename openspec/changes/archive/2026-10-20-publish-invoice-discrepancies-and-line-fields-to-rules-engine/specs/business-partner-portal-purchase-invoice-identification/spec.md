## MODIFIED Requirements

### Requirement: Both rules tables compare the same invoice and supplier-master fields

Both rules-engine entities SHALL offer the same comparable fields over the invoice's own columns, the
columns of the assigned supplier in the master and `SUPPLIER_EXISTS` (`true` with a supplier, null
without one), with the same codes, labels and value types, each read from the PERSISTED invoice
through the evaluation's options, so a later rule sees what an earlier action wrote. Those fields
SHALL be declared once and shared by both entities. The business entity SHALL additionally keep
`STATE`, the condition "the supplier belongs to the legal entity of the invoice", one field per
active custom-field definition of the header, one line field per active custom-field definition of
the line, and one discrepancy field per field of the extraction field dictionary; the identification
entity SHALL NOT offer them, because it is evaluated before step 2.

#### Scenario: Same vocabulary in both tables

- **WHEN** both entities are registered at boot
- **THEN** every invoice field, every supplier-master field and `SUPPLIER_EXISTS` appears in both with the same code and value type

#### Scenario: A later identification rule sees an earlier association

- **WHEN** an identification rule associates a supplier and a later identification rule reads `SUPPLIER_EXISTS` or a supplier-master field
- **THEN** the later rule sees the supplier the association stored

#### Scenario: Business-only fields stay in the business table

- **WHEN** the client opens the supplier-identification entity
- **THEN** `STATE`, the supplier/legal-entity condition, the custom-field fields, the line custom-field
  fields and the discrepancy fields are not offered

## ADDED Requirements

### Requirement: The business table publishes the header and line custom fields by their key

At boot, the business entity SHALL declare one field per active custom-field definition of the
purchase invoice header, with code `CF_<key>`, and one line field per active custom-field definition
of the purchase invoice line, with code `LINE_CF_<key>`. The key SHALL be used exactly as the
definition stores it, with no case change or other normalisation, so two keys that differ only in
case are two fields. Both SHALL map the definition type the same way: `TEXT`, `DATE` and `BOOLEAN` as
`TEXT`, `NUMBER` as `NUMBER` (the stored value as a number), `SELECT` as `OPTIONS` over the
definition's active options, compared by option code; `MULTISELECT` and `ENCRYPTED` SHALL register no
value field. The label SHALL be the English text of the definition label, else the first available,
else the key. A header field SHALL resolve the persisted value of the invoice, null without one. A line
field SHALL resolve, through the evaluation's options, a list with one value per stored position of
the invoice in ascending position number, null for a position without value; a condition on it holds
when some position holds (BR-AUTOMATION-RULES-ENGINE-018). A definition created or associated after
boot SHALL appear only after a restart, because the registration runs once per process.

#### Scenario: Header custom field code is the key

- **WHEN** the application boots with an active header definition of key `agencyCode` and type `TEXT`
- **THEN** the business entity has a `TEXT` field `CF_agencyCode`, and no field named after the definition id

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

At boot, the business entity SHALL declare one discrepancy field, of type `OPTIONS`, for each field of
the extraction field dictionary (BR-BPP-EXTRACTION-FIELD-001): the seeded FIXED fields and every active
custom-field definition of the header and of the line, whatever its type. The codes SHALL be:

| Dictionary field | Discrepancy code | Field kind |
| ---------------- | ---------------- | ---------- |
| FIXED, HEADER, `supplierInvoiceNumber` | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` (the code in upper snake case) | scalar |
| FIXED, LINE, `quantity` | `DISCREPANCY_LINE_QUANTITY` | line field |
| CUSTOM, HEADER, key `agencyCode` | `DISCREPANCY_CF_agencyCode` (key verbatim) | scalar |
| CUSTOM, LINE, key `locator` | `DISCREPANCY_LINE_CF_locator` (key verbatim) | line field |

Every discrepancy field SHALL offer exactly two options: code `true` with label `Yes` and code `false`
with label `No`; a rule reads `DISCREPANCY_<field> EQUALS true`. A HEADER discrepancy SHALL resolve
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
in the trace.

#### Scenario: Every dictionary field has its discrepancy

- **WHEN** the application boots with the 20 seeded FIXED fields, one active header definition
  `agencyCode` and one active line definition `locator`
- **THEN** the business entity declares 22 discrepancy fields, among them
  `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_CF_agencyCode` and
  `DISCREPANCY_LINE_CF_locator`, all of them `OPTIONS` fields with the options Yes (`true`) and No
  (`false`), the line ones (`DISCREPANCY_LINE_QUANTITY`, `DISCREPANCY_LINE_CF_locator`) declared as line fields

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

### Requirement: A discrepancy counts only in the first business evaluation after step 2

A discrepancy field SHALL see the step 2 reads only in the business evaluation the pipeline runs when
it resumes after that step 2 run (BR-BPP-PURCHASE-INVOICE-HEADER-031). The resume SHALL hand the reads
of that run to the business evaluation explicitly; no other evaluation receives them. In every other
business evaluation (a manual save, the manual transition `IN_REVIEW` → `EXTRACTED` and every other
`RE_IDENTIFICATION` entry, or a first pass that needed no step 2) every header discrepancy SHALL be
`false` and every line discrepancy SHALL be a list of `false`, one per position: `EQUALS true` on it
never holds, meaning "no pending discrepancy". The manual transition
`IN_REVIEW` → `EXTRACTED` therefore counts as the review of every discrepancy, even when the reviewer
changed no field. A new step 2 run (a reprocess from `EXTENSION_FAILED`) SHALL raise the discrepancies
of its own reads in the evaluation of its resume. When the required-fields check sends the resumed
invoice to `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-029), no business evaluation runs and the
discrepancies of that run are not evaluated.

#### Scenario: The resume evaluation sees the discrepancy

- **WHEN** the step 2 job writes its reads with `supplierInvoiceNumber` discrepant and resumes the pipeline
- **THEN** the business evaluation of that resume resolves `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` to `true`

#### Scenario: A manual save no longer sees it

- **WHEN** a reviewer saves the invoice after that resume
- **THEN** the business evaluation of the save resolves `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` to `false`

#### Scenario: Approving the review leaves the review state

- **WHEN** an invoice sent to `IN_REVIEW` by a discrepancy rule is moved manually to `EXTRACTED`
- **THEN** the identification runs again with origin `RE_IDENTIFICATION`, every discrepancy is `false`,
  and the discrepancy rule does not send the invoice back to `IN_REVIEW`

#### Scenario: A reprocess raises it again

- **WHEN** a failed step 2 is reprocessed and its new run marks the field discrepant again
- **THEN** the business evaluation of that run's resume resolves the discrepancy to `true`

#### Scenario: A line discrepancy outside the first evaluation

- **WHEN** a business evaluation that is not the resume after step 2 resolves `DISCREPANCY_LINE_CF_locator`
- **THEN** the fact is a list of `false`, one per position, and `EQUALS true` does not hold on it
