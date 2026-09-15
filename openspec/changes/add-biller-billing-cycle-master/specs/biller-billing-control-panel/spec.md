## RENAMED Requirements

- FROM: `### Requirement: The cycle offered comes from the customer master`
- TO: `### Requirement: The cycle offered comes from the cycle master`

- FROM: `### Requirement: Deleting a month is confirmed and resolves the period's run`
- TO: `### Requirement: Deleting a billing is confirmed and resolves its run`

## MODIFIED Requirements

### Requirement: The cycle offered comes from the cycle master

The cycle control SHALL offer the active billing cycles of the cycle master, never a hardcoded literal
and never a set derived by scanning the customer master.

When exactly one active cycle exists, it is preselected so the operator has one decision to make
instead of two. When none exists, the control is empty and the launch action is unavailable.

The master has THREE states and the screen SHALL distinguish them, because two of them look alike to
the operator and only one of them licenses a claim: a master that was read and carries cycles, a
master that was read and carries none, and a master that is not known — the read has not answered
yet, or it was refused. Only the second may say anything about the cycle master.

#### Scenario: A single cycle is preselected

- **WHEN** the cycle master holds exactly one active cycle
- **THEN** the cycle control offers that one value and has it already selected

#### Scenario: Several cycles are offered as a choice

- **WHEN** the cycle master holds more than one active cycle
- **THEN** every one of them is offered, each exactly once, and none is preselected

#### Scenario: An inactive cycle is not offered

- **WHEN** the cycle master holds a cycle whose active flag is off
- **THEN** that cycle is absent from the control, because an inactive cycle is not billable

#### Scenario: An empty customer master disables the launch

- **WHEN** the cycle master holds no active cycle
- **THEN** the cycle control offers nothing, the launch action is disabled, and the operator is told
  that there is no cycle to bill rather than being shown an empty control with no explanation

#### Scenario: A master that has not answered yet claims nothing

- **WHEN** the read of the cycle master has been issued and has not answered
- **THEN** the launch action is unavailable and the screen makes NO statement about the master —
  neither that it is empty nor that it could not be read

#### Scenario: A refused read is reported as a refused read

- **WHEN** the read of the cycle master is refused
- **THEN** the operator is told the cycles could not be read, and is NOT told that there is no cycle
  to bill

#### Scenario: A refused cycle read never breaks the screen that only needed it as a list

- **WHEN** a screen that reads the cycle master alongside its own data — a customer list, a customer
  form — is opened by an operator whose roles do not carry the cycle master's read permission
- **THEN** that screen still renders its own data with an empty cycle list, and the refusal never
  takes the whole screen down

### Requirement: Deleting a billing is confirmed and resolves its run

Deleting a billing SHALL be expressed to the operator as a period and a cycle, SHALL resolve that pair
to its run before acting, and SHALL require an explicit confirmation naming both the period and the
cycle and stating that the deletion is physical and irreversible.

The pair resolves through the run that holds its reservation: at most one run holds a given period and
cycle at a time, so the pair resolves to exactly one run with no ambiguity even though the run history
keeps every earlier released attempt. The screen never picks among several runs by guessing.

#### Scenario: A period resolves to one run

- **WHEN** an operator asks to delete the billing of a period and cycle that has one cancelled run in
  its history and one run holding the reservation
- **THEN** the deletion is directed at the run holding the reservation, and the cancelled run in the
  history is untouched

#### Scenario: A period with no registry entry cannot be deleted

- **WHEN** an operator asks to delete the billing of a period and cycle that has never been billed, or
  whose billing was already deleted
- **THEN** the operator is told there is nothing to delete for that pair and no deletion request is
  sent

#### Scenario: The confirmation names the period and the consequence

- **WHEN** an operator asks to delete the billing of `202607` for `C01`
- **THEN** a confirmation is presented that names `202607` and `C01` and states that this billing's
  invoices, lines and remittance are removed permanently, and nothing is sent until the operator
  confirms

#### Scenario: A sibling cycle is not named and not touched

- **WHEN** an operator asks to delete the billing of `202607` for `C01` while `202607` for `C02` is
  also billed
- **THEN** the confirmation names only `C01`, and confirming it leaves the `C02` billing intact

#### Scenario: Cancelling the confirmation does nothing

- **WHEN** an operator dismisses the confirmation
- **THEN** no deletion request is sent and the run is unchanged

#### Scenario: A completed deletion leaves the month billable again

- **WHEN** an operator confirms the deletion and the backend accepts it
- **THEN** the list refetches, the run reads as cancelled in the history, and the same period and
  cycle can be launched again from the same controls
