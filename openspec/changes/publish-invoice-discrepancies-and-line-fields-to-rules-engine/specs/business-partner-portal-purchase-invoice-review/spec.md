## ADDED Requirements

### Requirement: An invoice in review can be approved and reprocessed from the review screen

While the invoice is in the state `IN_REVIEW` and the screen is read-only, the toolbar SHALL offer an
**Aprobar y reprocesar** button (English: **Approve and reprocess**, translated in `en` and `es`). It
SHALL NOT be offered in any other state nor in edit mode. Clicking it SHALL run the existing manual
transition operation of the invoice from `IN_REVIEW` to `EXTRACTED` with the reviewer's account, which
re-runs the identification with origin `RE_IDENTIFICATION` (BR-BPP-PURCHASE-INVOICE-HEADER-007). That
run counts as the review of every discrepancy of the last step 2 run: every discrepancy is `false` in it, so no `EQUALS true` condition on one holds.
While the transition runs the button SHALL be disabled. On success the screen SHALL read the invoice
again and show it as stored after the run (its new state included) and confirm with a success
message; when a rule deleted the invoice, it SHALL show the invoice the operation returned. On failure
(for example an account without a role on the manual edge, BR-AUTOMATION-STATE-MACHINE-003) the error
SHALL be shown by the global GraphQL error handler and the screen SHALL keep the invoice as it was.

#### Scenario: Button offered only in review

- **WHEN** the review screen opens an invoice in `IN_REVIEW` in read-only mode
- **THEN** the Aprobar y reprocesar button is offered, and it is not offered for an invoice in
  `EXTRACTED`, `BLOCKED_WITHOUT_SUPPLIER` or `SENT_TO_SAP`, nor while editing

#### Scenario: Approve and reprocess

- **WHEN** the reviewer clicks Aprobar y reprocesar on an invoice in `IN_REVIEW`
- **THEN** the transition to `EXTRACTED` runs, the identification runs again, and the screen shows the
  invoice re-read after the run, in the state the run left it

#### Scenario: Discrepancies do not send it back

- **WHEN** the invoice went to `IN_REVIEW` through a rule on a discrepancy field and the reviewer
  clicks Aprobar y reprocesar without changing any field
- **THEN** the discrepancy rule does not hold in that run, so it does not send the invoice back to `IN_REVIEW`

#### Scenario: Transition rejected

- **WHEN** the reviewer's account holds no role of the manual edge `IN_REVIEW` → `EXTRACTED`
- **THEN** the operation fails, the error is shown, and the screen keeps showing the invoice in `IN_REVIEW`
