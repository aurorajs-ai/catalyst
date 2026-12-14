## MODIFIED Requirements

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

## ADDED Requirements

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
