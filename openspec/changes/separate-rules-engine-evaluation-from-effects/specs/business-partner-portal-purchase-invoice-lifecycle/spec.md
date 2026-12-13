# Spec Delta

## MODIFIED Requirements

### Requirement: The business actions move the invoice only from PROCESSING

The business table SHALL be evaluated only after the invoice is claimed in `PROCESSING`
(BR-BPP-PURCHASE-INVOICE-HEADER-053), so every business action starts from `PROCESSING`. `APPROVE`
SHALL move the invoice to `APPROVED` through the automatic edge from its stored state and SHALL
declare that `HOLD` and `REVIEW` exclude it: an `APPROVE` collected in the same evaluation as a `HOLD`
or a `REVIEW` SHALL NOT run, whatever their outcome, and SHALL stay in the invoice trace as an
`excluded` `RULE_ACTION` with the error `ACTION_EXCLUDED`. `HOLD` SHALL set `HELD` and move to
`BLOCKED`, and `REVIEW` SHALL set `RULE_REVIEW` and move to `IN_REVIEW`, each in the savepoint of its
action, through the automatic edges from `PROCESSING`. A `HOLD` rule stops the evaluation through the
stop flag of its row (configuration). A `HOLD` or `REVIEW` applied after another action already moved
the invoice SHALL fail through the missing edge and SHALL NOT undo it.

#### Scenario: APPROVE after HOLD in the same evaluation

- **WHEN** a business evaluation collects a `HOLD` rule and then an `APPROVE` rule
- **THEN** the invoice ends in `BLOCKED` with `HELD`, the `APPROVE` does not run, and it is traced as
  `excluded` naming the `HOLD` and its rule

#### Scenario: APPROVE after REVIEW in the same evaluation

- **WHEN** a business evaluation collects a `REVIEW` rule and then an `APPROVE` rule
- **THEN** the invoice ends in `IN_REVIEW` with `RULE_REVIEW`, the `APPROVE` does not run, and it is
  traced as `excluded` naming the `REVIEW` and its rule

#### Scenario: A failed HOLD still excludes the APPROVE

- **WHEN** a business evaluation collects a `HOLD` whose action fails and an `APPROVE`
- **THEN** the invoice stays in `PROCESSING` with neither `HELD` nor a move to `APPROVED`
- **AND** the trace holds the `HOLD` as failed with its error and the `APPROVE` as `excluded` with
  `ACTION_EXCLUDED`
- **AND** no hold release is scheduled and no state notice is sent

#### Scenario: APPROVE alone approves

- **WHEN** a business evaluation of an invoice in `PROCESSING` collects only an `APPROVE`
- **THEN** the invoice moves to `APPROVED` through the automatic edge, with no account
