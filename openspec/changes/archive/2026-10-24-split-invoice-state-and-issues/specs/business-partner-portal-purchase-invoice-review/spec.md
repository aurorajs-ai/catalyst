## ADDED Requirements

### Requirement: Only an invoice in review or in error can be modified

An invoice SHALL be editable only while its current state belongs to the `REVIEW` or the `ERROR`
category (`IN_REVIEW`, `ERROR`). In every other state (`RECEIVED`, `EXTENDING`, `EXTRACTED`,
`PROCESSING`, `BLOCKED`, `APPROVED`, `SENT`, `ARCHIVED`) the screen SHALL show the fields read-only and
SHALL NOT offer Modificar, and the save and update-by-id operations SHALL reject the request with HTTP
409 and the translation `business-partner-portal.error.purchaseInvoiceNotEditable` before writing
anything. The lock SHALL depend only on the state, never on the issues.

#### Scenario: Locked invoice in the screen

- **WHEN** the invoice is in `BLOCKED`, `APPROVED` or `PROCESSING`
- **THEN** the Modificar button is not available and every field is read-only

#### Scenario: Locked invoice in the backend

- **WHEN** a client calls the save operation for an invoice in `EXTRACTED`, `BLOCKED` or `SENT`
- **THEN** the operation answers 409 `purchaseInvoiceNotEditable` and no row changes

#### Scenario: An invoice in error can be corrected

- **WHEN** a reviewer saves an invoice in `ERROR` holding `TIMEOUT`
- **THEN** the save succeeds and the invoice stays in `ERROR`

### Requirement: The save only saves

The save operation and the update-by-id operation SHALL only persist the invoice data (header,
lines, taxes, breakdown, custom-field values and the manual-assignment copy with its trace lines).
They SHALL NOT change the state nor the issues, SHALL NOT evaluate any rules table, and SHALL NOT run
any check nor reprocess the invoice. Reprocessing is the manual transition to `EXTRACTED`.

#### Scenario: Save of an invoice in review

- **WHEN** the reviewer saves an `IN_REVIEW` invoice whose totals now add up
- **THEN** the data are stored, the invoice stays in `IN_REVIEW` with the same issues, and no rule
  action is traced

#### Scenario: A deleting rule does not run on save

- **WHEN** a business rule `DELETE` would match the saved invoice
- **THEN** the save stores the invoice and nothing deletes it

### Requirement: The detail shows the issues of the invoice

The review screen SHALL show, in read-only and edit mode, the issues the invoice holds, each with its
translated label in English and Spanish, next to its state. An invoice without issues SHALL show none.

#### Scenario: Issues visible

- **WHEN** the reviewer opens an `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` and `TAX_ERROR`
- **THEN** both issues are shown with their labels

### Requirement: The detail offers the flow actions by state and issue

Besides **Guardar** (Save), the review screen SHALL offer these buttons in read-only mode, each visible
only in the listed case, decided by a pure function of the invoice (state code, issues):

| Button (es / en) | Visible when | Runs |
| --- | --- | --- |
| **Reprocesar** / **Reprocess** | `IN_REVIEW` or `ERROR` | the reprocess operation, which picks `EXTENDING` or `EXTRACTED` from the issues and the step 2 decision |
| **Aceptar duplicada** / **Accept duplicate** | `IN_REVIEW` holding `DUPLICATED` | the existing force-duplicate operation |
| **Liberar retención** / **Release hold** | `BLOCKED` | the existing release-hold operation |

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

## MODIFIED Requirements

### Requirement: Modificar switches the whole invoice to edit; save and cancel return to read-only

The read-only screen SHALL offer a **Modificar** button that switches header, lines, line taxes,
breakdown and custom fields to edit mode together. In edit mode the screen SHALL offer **Guardar**
and **Cancelar**. A successful save SHALL return to read-only showing the saved invoice; cancel SHALL
discard every unsaved change and return to read-only. The whole invoice SHALL be one form model,
built with Signal Forms per the project canon, so header, lines and per-line custom fields are
validated and submitted together.

#### Scenario: Entering edit mode

- **WHEN** the reviewer clicks Modificar on an editable invoice
- **THEN** header, lines, taxes, breakdown and custom fields become editable at once

#### Scenario: Cancel discards

- **WHEN** the reviewer changes a line and clicks Cancelar
- **THEN** the screen returns to read-only showing the stored values

#### Scenario: Save returns to read-only

- **WHEN** the save succeeds
- **THEN** the screen returns to read-only showing the invoice as stored, in the same state

## REMOVED Requirements

### Requirement: A sent or archived invoice cannot be modified

**Reason**: The lock now covers every state except `IN_REVIEW` and `ERROR`.
**Migration**: See "Only an invoice in review or in error can be modified".

### Requirement: The save re-evaluates the invoice only in the rules engine

**Reason**: A save evaluated both rules tables and could move, delete or forward the invoice; saving
now only saves.
**Migration**: See "The save only saves"; reprocess with the manual transition to `EXTRACTED`.

### Requirement: An invoice in review can be approved and reprocessed from the review screen

**Reason**: The single button becomes a set of flow actions decided by state and issue, and the reprocess target is chosen by a backend operation.
**Migration**: See "The detail offers the flow actions by state and issue".
