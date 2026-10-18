## MODIFIED Requirements

### Requirement: The save re-evaluates the invoice only in the rules engine

After the save commits, the invoice SHALL be evaluated in the rules engine with the user's account,
first in the supplier-identification table and then in the business table, each once and each in its
own transaction with its trace (the two-table order that supersedes BR-BPP-PURCHASE-INVOICE-HEADER-016).
The save SHALL NOT move the invoice back to `EXTRACTED` and SHALL NOT re-run the tax validation. When
the save assigns a supplier to a `BLOCKED_WITHOUT_SUPPLIER` invoice, the invoice SHALL move to
`EXTRACTED` through the automatic transition and the full identification SHALL run, which includes
both evaluations once each (BR-BPP-PURCHASE-INVOICE-HEADER-007). When a rule deletes the invoice, the
operation SHALL return the invoice as saved.

#### Scenario: Save of an invoice in review

- **WHEN** the reviewer saves an `IN_REVIEW` invoice whose totals now add up
- **THEN** the rules engine evaluates it, the invoice is not moved to `EXTRACTED` and no tax-validation trace is written

#### Scenario: Save evaluates both tables in order

- **WHEN** the reviewer saves an editable invoice that was not blocked
- **THEN** the supplier-identification rules are evaluated first and the business rules afterwards, with the reviewer's account in both traces

#### Scenario: Save releases a blocked invoice

- **WHEN** the reviewer saves a `BLOCKED_WITHOUT_SUPPLIER` invoice with a supplier
- **THEN** the invoice moves to `EXTRACTED` and the identification runs once, evaluating each rules table once
