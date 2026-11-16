# Spec Delta

## MODIFIED Requirements

### Requirement: The detail offers the flow actions by state and issue

Besides **Guardar** (Save), the review screen SHALL offer these buttons in read-only mode, each visible
only in the listed case, decided by a pure function of the invoice (state code, issues, supplier) that
returns every flow action with the named conditions it is missing:

| Button (es / en) | Visible when | Runs |
| --- | --- | --- |
| **Reprocesar** / **Reprocess** | `IN_REVIEW` or `ERROR` | the reprocess operation, which picks `EXTENDING` or `EXTRACTED` from the issues and the step 2 decision |
| **Aceptar duplicada** / **Accept duplicate** | `IN_REVIEW` holding `DUPLICATED` | the existing force-duplicate operation |
| **Aceptar revisión** / **Accept review** | `IN_REVIEW` holding `DOUBTFUL_DOCUMENT`, not holding `EXTRACTION_FAILED`, with a supplier assigned (BR-BPP-PURCHASE-INVOICE-HEADER-075) | the accept-review operation, after the reviewer confirms each key field |
| **Liberar retención** / **Release hold** | `BLOCKED` | the existing release-hold operation |

A button SHALL be visible exactly when its action has no missing condition; the screen context and the
list's reprocess control SHALL read the same result as the buttons.
The screen SHALL show one Reprocess button and SHALL NOT decide the target state: the backend does.
The screen SHALL NOT check roles nor permissions: each operation is protected by the backend, and a
refusal SHALL be shown as the translated backend error by the global GraphQL error handler, keeping the
invoice as it was. While an action runs, every action button SHALL be disabled. On success the screen
SHALL read the invoice again and show it as stored (state and issues included), with a success
message.

#### Scenario: Buttons in review

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `EXTENDING_FAILED`
- **THEN** only Reprocess is offered, and clicking it moves the invoice to `EXTENDING`

#### Scenario: A duplicate offers both choices

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `DUPLICATED`
- **THEN** Reprocess and Accept duplicate are offered; for an `IN_REVIEW` invoice without `DUPLICATED`
  Accept duplicate is not

#### Scenario: A doubtful document without a supplier

- **WHEN** the screen shows an `IN_REVIEW` invoice holding `DOUBTFUL_DOCUMENT` with no supplier assigned
- **THEN** Accept review is not offered, and its decision names the missing supplier as its only missing
  condition

#### Scenario: Buttons in error

- **WHEN** the screen shows an `ERROR` invoice holding `TIMEOUT`
- **THEN** only Reprocess is offered

#### Scenario: Buttons in blocked

- **WHEN** the screen shows a `BLOCKED` invoice
- **THEN** only Release hold is offered

#### Scenario: No action in other states

- **WHEN** the screen shows an invoice in `EXTRACTED`, `PROCESSING`, `APPROVED` or `SENT`
- **THEN** no flow action is offered

#### Scenario: A refused action

- **WHEN** the reviewer's account holds no role of the manual edge `IN_REVIEW` → `EXTRACTED` and clicks
  Reprocess
- **THEN** the translated backend error is shown and the screen keeps the invoice in `IN_REVIEW`

## ADDED Requirements

### Requirement: The review screen publishes its context to the assistant

The invoice review screen SHALL publish its screen context under `business-partner-portal.purchase-invoice-header`:
its state as `status`, its issues as `issues`, every toolbar action with its missing conditions as
`actions`, the header values, totals and invoice-level warnings it shows as `facts`, and its lines and
tax breakdown tables as `rows`. Each datum SHALL come from the source the screen renders it from.

#### Scenario: The state and issues the reviewer sees

- **GIVEN** an `IN_REVIEW` invoice holding `DOUBTFUL_DOCUMENT` and `DUPLICATED`
- **WHEN** the context is read in Spanish
- **THEN** `status` carries the state name shown in the badge
- **AND** `issues` carries «Documento dudoso» and the label of `DUPLICATED`, as the badges show them

#### Scenario: Every action with its missing conditions

- **GIVEN** an `IN_REVIEW` invoice in read-only mode holding `DOUBTFUL_DOCUMENT` and no supplier
- **WHEN** the context is read
- **THEN** `actions` lists Modify, Reprocess, Accept duplicate, Accept review, Release hold, Save and
  Cancel, each marked available exactly when its button is visible
- **AND** Accept review is not available and names the missing supplier

#### Scenario: Edit mode hides the flow actions

- **GIVEN** the reviewer pressed Modify
- **WHEN** the context is read
- **THEN** Save and Cancel are available and every flow action and Modify name the edit mode as missing

#### Scenario: Only the warned rows, with the table counts

- **GIVEN** an invoice with 8 lines, line 3 carrying an unmatched tax warning, and 2 breakdown rows of
  which one carries an amount mismatch
- **WHEN** the context is read
- **THEN** the lines table carries count 8 and only line 3 with the warning text the grid shows, prefixed with the badge text of its tax
- **AND** the breakdown table carries count 2 and only the mismatching row with the warning text the
  breakdown shows

#### Scenario: Totals as the screen shows them

- **GIVEN** the reviewer is editing and the last preview derived a new total
- **WHEN** the context is read
- **THEN** the total fact carries the previewed total formatted as the breakdown shows it

#### Scenario: Leaving the screen withdraws its context

- **WHEN** the reviewer leaves the review screen
- **THEN** the next question to the assistant carries no screen context of that invoice
