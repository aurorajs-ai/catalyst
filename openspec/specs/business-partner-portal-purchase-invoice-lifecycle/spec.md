# business-partner-portal-purchase-invoice-lifecycle Specification

## Purpose

Defines where a purchase invoice is (its state) and why it is there (its issues): the 10-state
machine, the issues column and who owns each issue, the processing job that runs the checks and the
business table, the hold, the timeout sweep and the reprocess transition.

## Requirements

### Requirement: The invoice lifecycle has ten states and the transitions of the flow

The invoice state machine SHALL declare these states, in the existing categories:

| State | Category | Minimum state |
| --- | --- | --- |
| `RECEIVED` (initial) | `ENTRY` | yes |
| `EXTENDING` | `ENTRY` | no |
| `EXTRACTED` | `ENTRY` | no |
| `PROCESSING` | `ENTRY` | no |
| `IN_REVIEW` | `REVIEW` | no |
| `BLOCKED` | `WAITING` | no |
| `APPROVED` | `READY_TO_SEND` | yes |
| `SENT` | `SENT` | yes |
| `ARCHIVED` | `ARCHIVED` | yes |
| `ERROR` | `ERROR` | yes |

The initial configuration SHALL declare exactly these transitions, all without roles
(BR-AUTOMATION-STATE-MACHINE-003):

- automatic: `RECEIVED` → `EXTENDING`, `EXTRACTED`, `IN_REVIEW`, `ERROR`; `EXTENDING` → `EXTRACTED`,
  `IN_REVIEW`, `ERROR`; `EXTRACTED` → `PROCESSING`; `PROCESSING` → `IN_REVIEW`, `BLOCKED`, `APPROVED`,
  `ERROR`; `IN_REVIEW` → `EXTRACTED`, `EXTENDING`; `BLOCKED` → `APPROVED`; `APPROVED` → `SENT`, `ERROR`;
  `SENT` → `ARCHIVED`;
- manual: `IN_REVIEW` → `EXTRACTED`; `IN_REVIEW` → `EXTENDING`; `ERROR` → `EXTRACTED`, `EXTENDING`; `BLOCKED` →
  `APPROVED`.

`ERROR` SHALL have no automatic exit and two manual exits, to `EXTRACTED` and to `EXTENDING`, both
chosen by the reprocess operation; the generic transition SHALL refuse `ERROR` → `EXTENDING` like
any move to `EXTENDING` without `EXTENDING_FAILED`, so that edge is reachable only through the
reprocess. No edge SHALL lead from `ERROR` to `APPROVED`.

The states `EXTENSION_IN_PROGRESS`, `EXTENSION_FAILED`, `BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATE`,
`HELD`, `READY_TO_SEND`, `PENDING_APPROVAL`, `SENT_TO_SAP` and `SEND_ERROR` SHALL no longer be declared
nor named by the code. No data migration SHALL move existing invoices or machines.

#### Scenario: A new machine gets the ten states

- **WHEN** the application boots on a database without the invoice machine
- **THEN** the machine has the ten states with the categories of the table and exactly the listed
  transitions

#### Scenario: A manual transition needs a role

- **WHEN** an account with no role on the edge `IN_REVIEW` → `EXTRACTED` runs that transition
- **THEN** the transition is rejected

### Requirement: The invoice carries the issues that explain its state

The invoice SHALL have a non-nullable, read-only `issues` column, declared in its YAML as an array of
enum with an empty list as default and a GIN index. Its values SHALL be these 15 codes, each one
belonging to one state:

| Home state | Issues |
| --- | --- |
| `IN_REVIEW` | `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SEVERAL_SUPPLIERS`, `REQUIRED_FIELDS_MISSING`, `TAX_ERROR`, `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `RULE_REVIEW`, `WITHOUT_SUPPLIER`, `DUPLICATED` |
| `BLOCKED` | `HELD` |
| `SENT` | `ARCHIVE_FAILED` |
| `ERROR` | `TIMEOUT`, `SEND_ERP_ERROR` |

Only the portal code SHALL write the column, with typed constants. No generic create or update
SHALL accept it. An issue is always a reason and never a phase: the flow positions are states. An
invoice SHALL never hold issues of two home states at once. Every invoice in `IN_REVIEW`, `BLOCKED`
or `ERROR` SHALL hold at least one issue that says why. The column SHALL be filterable with
`{ issues: { contains: [...] } }`.

#### Scenario: A generic update cannot write the issues

- **WHEN** a client sends `issues` in a create or update request
- **THEN** the request is rejected and the stored issues do not change

#### Scenario: Filter by issue

- **WHEN** a client lists invoices with `where: { issues: { contains: ['WITHOUT_SUPPLIER'] } }`
- **THEN** only the invoices holding `WITHOUT_SUPPLIER` are returned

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
| `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` | extraction completion in `RECEIVED` | a person, with the manual transition to `EXTRACTED` |
| `EXTENDING_FAILED` | step 2 in `EXTENDING` | a person, with the manual transition to `EXTRACTED` or the manual repeat `IN_REVIEW` → `EXTENDING` |

The three issues a single event sets (`DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`)
SHALL be cleared only by a person, because the system cannot check them again. An automatic
transition SHALL NOT clear them. A step 2 discrepancy is not an issue: it is invoice data
(`stepTwoDiscrepancies`) that the business table reads.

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

### Requirement: Entering EXTRACTED enqueues the processing job and its claim is atomic

After the transaction that moves an invoice into `EXTRACTED` commits, the portal SHALL enqueue one
processing job whose payload is only the invoice id, with a job id deterministic per invoice so a
repeated enqueue while the job is alive is absorbed, and a finished job of an earlier entry does not
block a new one. A failed enqueue SHALL be logged; the timeout sweep re-enqueues the invoice. The job
SHALL open a transaction, read the invoice row with `SELECT … FOR UPDATE`, and move it from
`EXTRACTED` to `PROCESSING` in that same transaction only when the stored state is still
`EXTRACTED`. Otherwise it SHALL end without writing.

#### Scenario: Two simultaneous claims

- **WHEN** two processing jobs for the same `EXTRACTED` invoice claim it at the same time
- **THEN** exactly one moves it to `PROCESSING` and runs the checks, and the other ends without
  writing

#### Scenario: The invoice left EXTRACTED before the job ran

- **WHEN** a processing job runs for an invoice that is no longer in `EXTRACTED`
- **THEN** it ends without moving the invoice and without running any check

### Requirement: PROCESSING runs every check and only then the business table

In `PROCESSING` the portal SHALL run, with the current data and in this order: identification
(resolve and the supplier-identification table), the required-fields check, the verdict, the
duplicate check and the tax validation. Every check SHALL run, and each SHALL set or clear its
issues. Then:

- when the invoice holds any issue other than `RULE_REVIEW`, it SHALL move to `IN_REVIEW` with its
  issues written in the transaction of the move, and the business table SHALL NOT be evaluated;
- otherwise `RULE_REVIEW` SHALL be cleared and the business table SHALL be evaluated
  (BR-AUTOMATION-RULES-ENGINE-014 for the order of rules). The action `REVIEW` sets `RULE_REVIEW` and
  moves to `IN_REVIEW`; `HOLD` sets `HELD` and moves to `BLOCKED`; `APPROVE` moves to `APPROVED`;
  `DELETE` deletes the invoice; `FORWARD_PDF` forwards the PDF after the commit.

No step other than `PROCESSING` SHALL move the invoice on the result of the checks. An invoice no
rule moves SHALL stay in `PROCESSING`; the timeout sweep makes it visible. The rule "APPROVE with no
conditions, last" is client configuration, not code.

#### Scenario: A correct invoice reaches APPROVED through the final rule

- **WHEN** an invoice with no issue reaches `PROCESSING` and the business table has a last row
  `APPROVE` with no conditions
- **THEN** the invoice moves to `APPROVED`

#### Scenario: A duplicate is not approved by a rule

- **WHEN** an invoice that duplicates an earlier one reaches `PROCESSING` and a business rule would
  approve it
- **THEN** the invoice moves to `IN_REVIEW` with `DUPLICATED`, the business table is not evaluated
  and the invoice never reaches `APPROVED`

#### Scenario: A tax error is not held by a rule

- **WHEN** an invoice with an unmatched tax reaches `PROCESSING` and a business rule would hold it
- **THEN** the invoice moves to `IN_REVIEW` with `TAX_ERROR` and never reaches `BLOCKED`

#### Scenario: An invoice without supplier is not approved

- **WHEN** an invoice whose CIF matches no supplier reaches `PROCESSING` and a business rule would
  approve it
- **THEN** the invoice moves to `IN_REVIEW` with `WITHOUT_SUPPLIER`

#### Scenario: Every check runs

- **WHEN** an invoice misses a required field and has a tax error
- **THEN** it moves to `IN_REVIEW` holding both `REQUIRED_FIELDS_MISSING` and `TAX_ERROR`

#### Scenario: No rule moves the invoice

- **WHEN** an invoice with no issue reaches `PROCESSING` and no business rule moves it
- **THEN** it stays in `PROCESSING` until the timeout sweep moves it to `ERROR` with `TIMEOUT`

### Requirement: The business actions move the invoice only from PROCESSING

The business table SHALL be evaluated only after the invoice is claimed in `PROCESSING`
(BR-BPP-PURCHASE-INVOICE-HEADER-053), so every business action starts from `PROCESSING`. `APPROVE`
SHALL move the invoice to `APPROVED` through the automatic edge from its stored state and SHALL
declare that `HOLD` and `REVIEW` exclude it: an `APPROVE` collected in the same evaluation as a `HOLD`
or a `REVIEW` SHALL NOT run, whatever their outcome, and SHALL stay in the engine's decision of that
evaluation as `excluded` with the error `ACTION_EXCLUDED`. `HOLD` SHALL set `HELD` and move to
`BLOCKED`, and `REVIEW` SHALL set `RULE_REVIEW` and move to `IN_REVIEW`, each in the savepoint of its
action, through the automatic edges from `PROCESSING`. A `HOLD` rule stops the evaluation through the
stop flag of its row (configuration). A `HOLD` or `REVIEW` applied after another action already moved
the invoice SHALL fail through the missing edge and SHALL NOT undo it.

#### Scenario: APPROVE after HOLD in the same evaluation

- **WHEN** a business evaluation collects a `HOLD` rule and then an `APPROVE` rule
- **THEN** the invoice ends in `BLOCKED` with `HELD`, the `APPROVE` does not run, and the decision
  records it as `excluded` naming the `HOLD` and its rule

#### Scenario: APPROVE after REVIEW in the same evaluation

- **WHEN** a business evaluation collects a `REVIEW` rule and then an `APPROVE` rule
- **THEN** the invoice ends in `IN_REVIEW` with `RULE_REVIEW`, the `APPROVE` does not run, and the
  decision records it as `excluded` naming the `REVIEW` and its rule

#### Scenario: A failed HOLD still excludes the APPROVE

- **WHEN** a business evaluation collects a `HOLD` whose action fails and an `APPROVE`
- **THEN** the invoice stays in `PROCESSING` with neither `HELD` nor a move to `APPROVED`
- **AND** the decision records the `HOLD` as failed with its error and the `APPROVE` as `excluded`
  with `ACTION_EXCLUDED`
- **AND** no hold release is scheduled and no state notice is sent

#### Scenario: APPROVE alone approves

- **WHEN** a business evaluation of an invoice in `PROCESSING` collects only an `APPROVE`
- **THEN** the invoice moves to `APPROVED` through the automatic edge, with no account

### Requirement: A held invoice waits in BLOCKED until its release

After the evaluation that moved the invoice to `BLOCKED` commits, the portal SHALL schedule its
release after the days of the `HOLD` parameter. The release, automatic when the days pass or manual
through the release-hold operation with its own permission, SHALL move the invoice from `BLOCKED` to
`APPROVED` and clear `HELD` in the same transaction, and SHALL send the `HOLD_RELEASED` notice after
the commit. A release of an invoice no longer in `BLOCKED` SHALL do nothing. Leaving `BLOCKED` through
the generic manual transition SHALL be refused with 409; the release-hold operation is the manual
exit.

#### Scenario: The hold expires

- **WHEN** the release job of an invoice held for 3 days runs and the invoice is still in `BLOCKED`
- **THEN** the invoice moves to `APPROVED`, `HELD` is cleared and the send job is enqueued

#### Scenario: Released by hand meanwhile

- **WHEN** the release job runs for an invoice a user already released
- **THEN** it does nothing

### Requirement: Entering IN_REVIEW or ERROR notifies by issue

After the transaction that moves the invoice into `IN_REVIEW` commits, the portal SHALL send to the
subscribed contacts of the invoice's legal entity one notice per issue that has its own notice type
(`WITHOUT_SUPPLIER` → `BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATED` → `DUPLICATE_INVOICE`,
`SUPPLIER_TIN_MISMATCH` → `SUPPLIER_TIN_MISMATCH`), and `INVOICE_IN_REVIEW` when none of its issues
has one. Entering `ERROR` with `SEND_ERP_ERROR` SHALL send `SAP_SEND_ERROR`; `TIMEOUT` SHALL send no
notice. An invoice without legal entity SHALL get no notice. The notice types SHALL keep their names.

#### Scenario: A missing supplier notifies with its own notice

- **WHEN** `PROCESSING` moves an invoice of legal entity A to `IN_REVIEW` with `WITHOUT_SUPPLIER`
- **THEN** the contacts of A receive `BLOCKED_WITHOUT_SUPPLIER` and not `INVOICE_IN_REVIEW`

#### Scenario: A tax error notifies the review

- **WHEN** `PROCESSING` moves an invoice to `IN_REVIEW` with only `TAX_ERROR`
- **THEN** the contacts receive `INVOICE_IN_REVIEW`

### Requirement: A timeout sweep moves stuck invoices to ERROR

An hourly cron SHALL run under a PostgreSQL advisory lock, so only one instance acts per pass. On each
pass it SHALL read `businessPartnerPortal.processing.timeoutMinutes` from key-value (60 when the key
has no value) and SHALL:

- move to `ERROR`, leaving `TIMEOUT` as its only issue in the same transaction (an invoice never holds
  issues of two home states at once; what is dropped is recomputed by the next `PROCESSING`), every invoice in `RECEIVED`,
  `EXTENDING` or `PROCESSING` whose last write (`updatedAt`) is older than the timeout, re-reading the
  row with `SELECT … FOR UPDATE` and acting only if it is still in that state;
- enqueue the processing job again for every invoice waiting in `EXTRACTED` longer than the timeout.

The sweep SHALL NOT watch `SENT` nor any other state. The key SHALL be seeded at boot with no value.

#### Scenario: A stuck invoice ends in ERROR

- **WHEN** an invoice has been in `PROCESSING` for 90 minutes and the timeout is 60
- **THEN** the sweep moves it to `ERROR` with `TIMEOUT` and sends no notice

#### Scenario: The sweep replaces the issues the invoice carried

- **WHEN** the sweep moves a stuck invoice holding `TAX_ERROR` to `ERROR`
- **THEN** the invoice holds exactly `TIMEOUT`

#### Scenario: A lost processing job is enqueued again

- **WHEN** an invoice has waited in `EXTRACTED` for 90 minutes with a timeout of 60
- **THEN** the sweep enqueues its processing job

#### Scenario: Two instances

- **WHEN** two instances fire the cron at the same time
- **THEN** only the one holding the advisory lock moves or enqueues anything

#### Scenario: The key changes without a restart

- **WHEN** an operator sets the timeout to 30 between two passes
- **THEN** the next pass uses 30

#### Scenario: A sent invoice is not watched

- **WHEN** an invoice has been in `SENT` for a day
- **THEN** the sweep does not touch it

### Requirement: A failed step 2 can be repeated only while the invoice holds EXTENDING_FAILED

The manual, role-gated transition `IN_REVIEW` → `EXTENDING` SHALL run only when the invoice holds
`EXTENDING_FAILED`; otherwise the transition operation SHALL refuse it with HTTP 409 before writing:
without the condition the model could be relaunched on any invoice under review. From the screen it is
reached through the reprocess operation, which also moves an invoice without `EXTENDING_FAILED` to
`EXTENDING` when it decides step 2 again (it is a different operation from the generic transition). The transition SHALL clear `EXTENDING_FAILED` in its
own transaction and SHALL change no other issue. Entering `EXTENDING` enqueues the step 2 job as on
the first pass; the run ends in `EXTRACTED`, or in `IN_REVIEW` with `EXTENDING_FAILED` when it fails.

#### Scenario: Repeat after a model failure

- **WHEN** a user with a role on `IN_REVIEW` → `EXTENDING` repeats step 2 on an invoice holding
  `EXTENDING_FAILED`
- **THEN** the invoice is in `EXTENDING` without `EXTENDING_FAILED` and the step 2 job is enqueued

#### Scenario: Repeat refused without the issue

- **WHEN** a user moves to `EXTENDING` an `IN_REVIEW` invoice that does not hold `EXTENDING_FAILED`
- **THEN** the operation answers 409, the invoice stays in `IN_REVIEW` and no job is enqueued

### Requirement: Reprocessing is one operation that picks the transition from the issues

The portal SHALL expose one reprocess operation (GraphQL mutation and REST endpoint) behind its own
permission `businessPartnerPortal.purchaseInvoiceHeader.reprocess`. It SHALL read the stored invoice
and run, with the current account and the role check of the edge, exactly one manual transition:

- from `IN_REVIEW` holding `EXTENDING_FAILED` → `EXTENDING` (repeat step 2);
- from `IN_REVIEW` otherwise, or from `ERROR` → identify the invoice again, decide step 2 again with
  the supplier now stored (the shared routine of the identification capability) and move to
  `EXTENDING` when step 2 is needed and to `EXTRACTED` otherwise, only if the locked row is still in
  the state it was read in;

In any other state it SHALL answer 409 before writing. The user never chooses the target state. In the
transaction of the routine move (from `IN_REVIEW` without `EXTENDING_FAILED`, and from `ERROR`, to
`EXTENDING` or `EXTRACTED`) the portal SHALL clear `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` and
`EXTENDING_FAILED`, SHALL empty `stepTwoDiscrepancies` (the person reviewed them), and, when it leaves
`ERROR`, SHALL clear `TIMEOUT` and `SEND_ERP_ERROR`. The repeat of step 2 (`IN_REVIEW` holding
`EXTENDING_FAILED`) SHALL clear only `EXTENDING_FAILED` and change no other issue nor
`stepTwoDiscrepancies`: step 2 replaces the discrepancy list when it succeeds. Entering `EXTRACTED`
then enqueues the processing job and entering `EXTENDING` the step 2 job; the operation SHALL NOT run
the checks of `PROCESSING` itself. A failed send is retried by reprocessing the whole invoice, so the
checks run again (without the OCR nor the model) before it can reach `APPROVED`. The generic
transition operation keeps working for the same edges and stays a literal move: it decides nothing.

#### Scenario: Reprocess an invoice in review

- **WHEN** a user with the reprocess permission and a role on `IN_REVIEW` → `EXTRACTED` reprocesses an
  invoice holding `TAX_ERROR`
- **THEN** the invoice is in `EXTRACTED` and its processing job is enqueued

#### Scenario: Reprocess decides step 2 again

- **WHEN** a user reprocesses an `IN_REVIEW` invoice holding `WITHOUT_SUPPLIER` after the supplier was
  created in the master, and the profile of that supplier asks for a field
- **THEN** the invoice is identified (the supplier is assigned), moves to `EXTENDING` and the step 2
  job is enqueued

#### Scenario: Reprocess without step 2

- **WHEN** the same user reprocesses an `IN_REVIEW` invoice whose profile asks for no field
- **THEN** the invoice moves to `EXTRACTED`

#### Scenario: Reprocess after a failed step 2

- **WHEN** the user reprocesses an `IN_REVIEW` invoice holding `EXTENDING_FAILED`
- **THEN** the invoice moves to `EXTENDING` without `EXTENDING_FAILED` and the step 2 job is enqueued

#### Scenario: Reprocess a timed-out invoice

- **WHEN** a user with a role on `ERROR` → `EXTRACTED` reprocesses an invoice holding `TIMEOUT`, and
  its supplier profile asks for no field
- **THEN** the invoice is in `EXTRACTED` without `TIMEOUT` and its processing job is enqueued

#### Scenario: Reprocess from ERROR decides step 2 again

- **WHEN** a user with a role on `ERROR` → `EXTENDING` reprocesses an invoice holding
  `SEND_ERP_ERROR` or `TIMEOUT` whose supplier profile needs step 2
- **THEN** the invoice moves to `EXTENDING` without that issue and the step 2 job is enqueued

#### Scenario: The generic transition cannot take ERROR to EXTENDING

- **WHEN** a user moves an `ERROR` invoice to `EXTENDING` with the generic transition operation
- **THEN** the operation answers 409 and nothing changes

#### Scenario: Retry a failed send

- **WHEN** a user reprocesses an invoice holding `SEND_ERP_ERROR`
- **THEN** `SEND_ERP_ERROR` is cleared, `PROCESSING` runs every check and, with no issue and an
  approving rule, the invoice reaches `APPROVED` and a new send job is enqueued

#### Scenario: Reprocess empties the discrepancies

- **WHEN** a reviewer reprocesses an `IN_REVIEW` invoice without `EXTENDING_FAILED` whose `stepTwoDiscrepancies` lists
  `supplierInvoiceNumber`
- **THEN** `stepTwoDiscrepancies` is empty after the move, so no `DISCREPANCY_*` field holds in the
  next business evaluation

#### Scenario: Reprocess in a state without exit

- **WHEN** a user reprocesses an invoice in `APPROVED`
- **THEN** the operation answers 409 and nothing changes

#### Scenario: Reprocess without the role of the edge

- **WHEN** the user holds the reprocess permission but no role on `IN_REVIEW` → `EXTRACTED`
- **THEN** the move is refused and the invoice keeps its state and its issues; the identification
  the routine ran first may have updated the supplier, the legal entity and their copied data,
  which is the same result the next `PROCESSING` produces

### Requirement: Every evaluation of an invoice table leaves one engine decision

Each evaluation of the supplier-identification table and of the business table SHALL leave exactly
one decision in the engine's record, with the invoice id as item and the account that caused it (none
when the system acted), committed with the evaluation. The portal SHALL write no record of its own
for it, and its trace SHALL NOT hold a rule-action event.

#### Scenario: Both tables in one processing

- **WHEN** an invoice runs through `PROCESSING` and reaches the business table
- **THEN** the engine holds one decision of the supplier-identification entity and one of the
  business entity for that invoice, and the invoice trace holds no rule-action row

#### Scenario: A manual action carries its account

- **WHEN** a user's operation causes an evaluation of an invoice table
- **THEN** its decision stores that user's account

#### Scenario: A system run has no account

- **WHEN** the processing job evaluates an invoice table
- **THEN** its decision stores no account

### Requirement: Engine decisions of an invoice survive its deletion

Deleting an invoice, through the API or through a successful `DELETE` rule action, SHALL keep the
engine's decisions of that invoice, as it keeps its state history; the decision of the evaluation
whose `DELETE` removed the invoice SHALL be recorded like any other (successor of
BR-BPP-PURCHASE-INVOICE-HEADER-022). Lines, line taxes, tax breakdown and trace rows are still
deleted with the invoice.

#### Scenario: A DELETE rule removes the invoice

- **WHEN** a business evaluation applies a successful `DELETE`
- **THEN** the invoice and its trace rows are deleted, and the decision of that evaluation, with the
  `DELETE` as succeeded, is recorded and kept

#### Scenario: Deletion through the API

- **WHEN** an invoice with earlier decisions is deleted through the API
- **THEN** its decisions remain readable by its id

### Requirement: A failed PDF forward is corrected by the trace, not by the decision

A `FORWARD_PDF` action succeeds inside the evaluation, and its mail leaves only after the commit.
When the mail then fails, the portal SHALL write a `PDF_FORWARD_FAILED` trace row with the recipients
and the cause, and the engine's decision SHALL keep the action as succeeded: the trace row is the
only correction.

#### Scenario: The mail fails after the commit

- **WHEN** a `FORWARD_PDF` rule matches and the mail to its mailboxes fails after the evaluation
  commits
- **THEN** the decision shows the `FORWARD_PDF` as succeeded and the trace holds a
  `PDF_FORWARD_FAILED` row with the recipients and the cause
