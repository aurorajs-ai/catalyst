## MODIFIED Requirements

### Requirement: The save only saves

The save operation and the update-by-id operation SHALL only persist the invoice data (header,
lines, taxes, breakdown, custom-field values and the manual-assignment copy with its trace lines).
They SHALL NOT change the state nor the issues, SHALL NOT evaluate any rules table, and SHALL NOT run
any check nor reprocess the invoice. Reprocessing is the manual transition to `EXTRACTED`.

#### Scenario: Save of an invoice in review

- **WHEN** the reviewer saves an `IN_REVIEW` invoice whose totals now add up
- **THEN** the data are stored, the invoice stays in `IN_REVIEW` with the same issues, and no engine
  decision is recorded for it

#### Scenario: A deleting rule does not run on save

- **WHEN** a business rule `DELETE` would match the saved invoice
- **THEN** the save stores the invoice and nothing deletes it

## ADDED Requirements

### Requirement: The timeline shows each engine decision with its actions

The invoice timeline SHALL show one entry per engine decision of the invoice, merged in time order
with the state moves and the trace events. Its title SHALL tell the supplier-identification table
from the business table. Its first level, always visible, SHALL list the actions of the matched
rules, each with its rule, action type, status (succeeded, failed or excluded), parameters and error.

#### Scenario: A decision with actions

- **WHEN** a business evaluation matched a rule that ran `HOLD` and excluded an `APPROVE`
- **THEN** the timeline shows one business-table entry listing the `HOLD` with its rule, status and
  parameters, and the `APPROVE` as excluded with its error

#### Scenario: A decision where no rule matched

- **WHEN** an identification evaluation matched no rule
- **THEN** the timeline shows one identification-table entry that states no rule matched

#### Scenario: The two tables are told apart

- **WHEN** an invoice has a decision of each table
- **THEN** each entry's title names its own table

#### Scenario: Other trace events stay

- **WHEN** the invoice also has trace events such as `SUPPLIER_DATA_COPIED`
- **THEN** they keep their own timeline entries next to the decisions

### Requirement: The timeline explains why each rule held or not

Each decision entry SHALL offer a collapsible "why" section, closed by default, listing every
evaluated rule of that decision, matched or not, and for each condition its field, operator, operand
(value or values), the fact the decision recorded for that field, and its outcome (held, not held or
error with its message).

#### Scenario: Why a rule did not hold

- **WHEN** the reviewer opens the "why" section of a decision whose rule required supplier tax id
  `B11111111` and recorded the fact `B22222222`
- **THEN** the section shows that rule as not matched, its condition with operand `B11111111`, fact
  `B22222222` and outcome not held

#### Scenario: Closed by default

- **WHEN** the review screen opens
- **THEN** every "why" section of the timeline is closed and only the actions are visible
