## MODIFIED Requirements

### Requirement: Each issue is set and cleared by its owner

Each check SHALL own its issues: every time it runs it SHALL set its issue when it finds the problem
and clear it when it no longer finds it, so a reprocess clears what a person already fixed. The
owners are:

| Issue | Set by | Cleared by |
| --- | --- | --- |
| `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SEVERAL_SUPPLIERS`, `WITHOUT_SUPPLIER` | verdict in `PROCESSING` | verdict in `PROCESSING` |
| `REQUIRED_FIELDS_MISSING` | required-fields check in `PROCESSING` | same check |
| `DUPLICATED` | duplicate check in `PROCESSING` | same check |
| `TAX_ERROR` | tax validation in `PROCESSING` | same check |
| `RULE_REVIEW` | business action `REVIEW` | the business evaluation of a later `PROCESSING`, before it evaluates |
| `HELD` | business action `HOLD` | the hold release (automatic or manual) |
| `ARCHIVE_FAILED` | archive job, attempts exhausted | archive job, on success |
| `TIMEOUT` | timeout sweep | the reprocess, or the manual transition `ERROR` → `EXTRACTED` |
| `SEND_ERP_ERROR` | send job or send enqueue | the reprocess, or the manual transition `ERROR` → `EXTRACTED` |
| `EXTRACTION_FAILED` | extraction completion in `RECEIVED` (with `DOUBTFUL_DOCUMENT` when the document is doubtful) | a person, with the manual transition to `EXTRACTED` |
| `DOUBTFUL_DOCUMENT` | step 2 in `EXTENDING`, at the end of every successful run of an invoice whose doubt is open; extraction completion, together with `EXTRACTION_FAILED` | a person: the manual transition to `EXTRACTED`, the accept review or the reprocess |
| `EXTENDING_FAILED` | step 2 in `EXTENDING` | a person, with the manual transition to `EXTRACTED` or the manual repeat `IN_REVIEW` → `EXTENDING` |

The three issues a single event sets (`DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`)
SHALL be cleared only by a person, because the system cannot check them again. An automatic
transition SHALL NOT clear them. A reprocess that clears `DOUBTFUL_DOCUMENT` of an invoice whose doubt
is still open (not accepted) returns it to step 2, which sets the issue again (doc-15 decisions 7 and
8). A step 2 discrepancy is not an issue: it is invoice data (`stepTwoDiscrepancies`) that the business
table reads.

#### Scenario: A reprocess clears what the reviewer fixed

- **WHEN** an invoice in `IN_REVIEW` with `TAX_ERROR` has its tax corrected and a reviewer moves it to
  `EXTRACTED`
- **THEN** the tax validation of the next `PROCESSING` clears `TAX_ERROR`

#### Scenario: The manual transition clears the person-owned issues

- **WHEN** a reviewer moves an `IN_REVIEW` invoice holding `EXTENDING_FAILED` and `WITHOUT_SUPPLIER`
  to `EXTRACTED`
- **THEN** `EXTENDING_FAILED` is cleared in the transaction of the move and `WITHOUT_SUPPLIER` stays
  until the verdict runs again

#### Scenario: An automatic return keeps the person-owned issues

- **WHEN** the supplier master release moves an `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` and
  `EXTENDING_FAILED` to `EXTRACTED` or `EXTENDING`
- **THEN** `WITHOUT_SUPPLIER` is cleared in the move, `EXTENDING_FAILED` stays and the next
  `PROCESSING` sends the invoice back to `IN_REVIEW`

#### Scenario: Step 2 sets the doubt issue

- **WHEN** step 2 ends successfully for a doubtful invoice whose doubt was not accepted
- **THEN** the invoice is in `IN_REVIEW` holding `DOUBTFUL_DOCUMENT`

## ADDED Requirements

### Requirement: Accepting the review of a doubtful invoice records that a person resolved the doubt

The purchase invoice SHALL have a nullable date-time column `doubtAcceptedAt`. The accept-review
operation, behind its own permission, SHALL keep its preconditions (`IN_REVIEW` holding
`DOUBTFUL_DOCUMENT`, without `EXTRACTION_FAILED`, with a supplier) and its manual move to `EXTRACTED`
with the changes of every manual entry, and SHALL set `doubtAcceptedAt` to the current time in the
transaction of that move (extends BR-BPP-PURCHASE-INVOICE-HEADER-052; doc-15 decision 8). Once it is
set, no return to the flow SHALL request the reconciliation nor end step 2 in `IN_REVIEW` for doubt.
The generic manual transition to `EXTRACTED` SHALL NOT set it: it stays a literal move. No input of the
create, update or review operations SHALL carry `doubtAcceptedAt`.

#### Scenario: Accept review closes the doubt

- **WHEN** a user with the accept-review permission accepts the review of an `IN_REVIEW` invoice
  holding `DOUBTFUL_DOCUMENT` with a supplier
- **THEN** the invoice is in `EXTRACTED` without `DOUBTFUL_DOCUMENT` and `doubtAcceptedAt` holds the
  time of the move

#### Scenario: An accepted doubt never returns

- **WHEN** an invoice whose doubt was accepted later lands in `IN_REVIEW` for `TAX_ERROR` and is
  reprocessed with no unread profile field
- **THEN** it moves to `EXTRACTED` without calling the model and without `DOUBTFUL_DOCUMENT`

#### Scenario: The generic transition does not accept the doubt

- **WHEN** a reviewer moves a doubtful `IN_REVIEW` invoice to `EXTRACTED` with the generic transition
- **THEN** `doubtAcceptedAt` stays null, and a later reprocess returns the invoice to `IN_REVIEW` with
  `DOUBTFUL_DOCUMENT` through step 2

#### Scenario: Refused outside the doubt

- **WHEN** accept review is called for an `IN_REVIEW` invoice without `DOUBTFUL_DOCUMENT`
- **THEN** it is refused and `doubtAcceptedAt` stays null
