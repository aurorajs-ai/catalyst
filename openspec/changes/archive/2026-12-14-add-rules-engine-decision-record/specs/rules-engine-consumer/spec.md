## RENAMED Requirements

- FROM: `### Requirement: The consumer calls the evaluation and logs the result`
- TO: `### Requirement: The consumer calls the evaluation with the account that caused it`

## MODIFIED Requirements

### Requirement: The consumer calls the evaluation with the account that caused it

The consumer SHALL call `evaluate` with its `entityType`, the item, its repository options and the
account that caused the evaluation (none when the system acted), at the moments its own process
decides (for example after extraction or after a manual correction), passing its transaction when it
has one. The consumer SHALL NOT write its own record of the evaluation: the engine records every
decision (PRD F14), and the consumer reads it by entity and item through the engine's read API or a
navigation by item id. An action handler SHALL signal success by returning and failure by throwing,
and MAY return an output object the result carries back to the consumer.

#### Scenario: Evaluation inside the consumer's transaction

- **WHEN** the consumer evaluates an item inside its transaction and that transaction rolls back
- **THEN** none of the actions' writes persist, and neither does the decision

#### Scenario: Failure is visible to the consumer

- **WHEN** an action handler throws
- **THEN** the consumer receives that action as failed with the thrown message in the result, and the
  decision records it as failed

#### Scenario: The account reaches the decision

- **WHEN** the consumer evaluates on behalf of account A
- **THEN** the decision of that evaluation stores A

#### Scenario: The consumer keeps no copy

- **WHEN** a consumer needs to show what an evaluation did
- **THEN** it reads the engine's decisions of its item, not a record of its own

### Requirement: Fixture proof

The `fixture` bounded context SHALL prove the capability on `fixture/stateful-item`, with no
business logic: it registers fields `CODE` (`TEXT`), `CHANNEL` (`TEXT`, a nullable column) and
`STATE` (`OPTIONS`, the code of the item's persisted state, read through the given options, with the
machine's states as options); actions that imitate PRD F8 without side effects — `FORWARD` (required
`EMAIL_LIST` parameter `recipients`), `HOLD` (required `NUMBER` parameter `days`) and
`ASSOCIATE_PARTNER` (required `REFERENCE` parameter `partnerCode`, searched in a fixed in-code list
of fake partners) — each returning its parameters as output; an action that always fails; and
`MOVE_TO_STATE` bound to the item's own state machine. An acceptance test SHALL cover registration
and reboot, metadata sync, the options query, every operator, priority order, a later rule NOT
matching on the effect of an earlier rule of the same evaluation and matching on it in the next
evaluation, an earlier rule not re-evaluated, a failing action between two succeeding ones, an
unregistered code, re-evaluation, moving to a state and the decision each evaluation records (its
facts, its rules and its content hash), with the rules authored as decision tables.

#### Scenario: End-to-end evaluation

- **WHEN** a fixture item with code `A-1` in state `RECEIVED` is evaluated against a definition
  whose row has the condition cell `CODE EQUALS "A-1"` and the action cells `FORWARD` to
  `1@contoso.com` and `2@contoso.com`, `FAIL` and `MOVE_TO_STATE` to `READY`
- **THEN** the result lists `FORWARD` succeeded with both recipients as output, `FAIL` failed, and
  the move succeeded
- **AND** the item is in `READY` with one automatic history row

#### Scenario: End-to-end step boundary

- **WHEN** a fixture item in `RECEIVED` is evaluated against a first row that moves it to `READY` and
  a later row with the condition `STATE EQUALS "READY"`
- **THEN** the first evaluation moves the item and reports the later row as not matched
- **AND** a second evaluation of the same item matches the later row

#### Scenario: End-to-end decision record

- **WHEN** the fixture item of "End-to-end evaluation" has been evaluated
- **THEN** one decision of `FixtureStatefulItem` and that item is readable through the API, with
  `facts.CODE` equal to `A-1`, the row's rule as matched with `FORWARD` succeeded and `FAIL` failed,
  and a 64-character content hash
