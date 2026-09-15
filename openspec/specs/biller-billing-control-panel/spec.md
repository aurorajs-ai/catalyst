## Purpose

Defines the operator's control plane over the billing engine: the panel from which a month is
launched, its run is watched stage by stage, a failed customer is retried and a month's billing is
deleted so the demonstration can be repeated.

## Requirements

### Requirement: The operator launches a month from the runs list

The runs list SHALL offer, above the table of runs, a period control, a cycle control and a launch action, and pressing that action SHALL launch exactly the period and cycle shown in those controls.

The period is expressed to the operator as a month and submitted as `AAAAMM`. On success the list
refetches so the launched run appears in the table without the operator navigating anywhere.

#### Scenario: A launch adds a run to the visible table

- **WHEN** an operator picks July 2026, picks a cycle and presses the launch action
- **THEN** the run is launched for period `202607` and that cycle, and the table the operator is
  already looking at shows the new run, without a page change and without a manual refresh

#### Scenario: The launch action is unavailable while it is in flight

- **WHEN** an operator presses the launch action and the request has not yet answered
- **THEN** the action is disabled until the request settles, so a second press cannot produce a
  second launch attempt for the same period

#### Scenario: No period, no launch

- **WHEN** the period control is empty
- **THEN** the launch action is disabled and no request is sent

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

#### Scenario: An empty cycle master disables the launch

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

### Requirement: A refused launch is shown through the panel's existing error path

A launch the backend refuses SHALL reach the operator through the panel's existing GraphQL error presentation, and the screen SHALL NOT introduce a second error path of its own.

The engine refuses a period that is already billed and a period that already has a run in progress
(BR-BILLER-009, BR-BILLER-010). The panel presents the refusal, leaves the controls filled in as the
operator left them, and creates no run row.

#### Scenario: An already-billed month is refused visibly

- **WHEN** an operator launches a period whose run already reached completion
- **THEN** the refusal is presented to the operator through the panel's standard error presentation,
  the table gains no row, and the period and cycle the operator chose are still selected

#### Scenario: A refusal does not leave the screen stuck

- **WHEN** a launch is refused
- **THEN** the launch action becomes available again, so the operator can correct the period and try
  once more

#### Scenario: The screen adds no duplicate message

- **WHEN** a launch is refused
- **THEN** exactly one message about that refusal is presented, not one from the shared error path
  and a second one written by the screen

### Requirement: The panel shows the run advancing before its first counter moves

The run screen SHALL present the six stages from the moment the run exists, showing every stage that has not yet started as pending, so the operator is never shown an empty area or a "no data" message between the launch and the first counter movement.

A launch returns the run in state `CREATED`, and the first stage row may not exist yet.

#### Scenario: A just-created run is legible

- **WHEN** an operator opens a run whose state is `CREATED` and which has no stage row yet
- **THEN** all six stages are listed as pending, the run's state is shown, and the screen indicates
  that the run is starting rather than that there is nothing to show

#### Scenario: A stage that has no row yet is pending, not missing

- **WHEN** a run is in progress and only the first three stages have rows
- **THEN** the three remaining stages are still listed, as pending, in their fixed order

### Requirement: Progress is read from the stage counters

The stepper SHALL derive every count it shows from the run's persisted stage counters and SHALL NOT consult the queue backend, per the `biller-billing-run` requirement "Stage counters are the panel's data source" (BR-BILLER-013).

The stage a run is currently on is the first stage with a start timestamp and no end timestamp. A
job counts as failed only once it has exhausted its retries, so a job the queue is still retrying
renders as pending and never as an error.

#### Scenario: A stage in flight reads its counters

- **WHEN** the customer stage reports seven jobs total, five completed, one failed and one pending
- **THEN** the stepper shows that stage as the current one and renders those four numbers as
  reported, with no arithmetic of its own that could contradict them

#### Scenario: The current stage is the first open one

- **WHEN** two stages have both a start and an end timestamp and the third has a start timestamp and
  no end timestamp
- **THEN** the third is presented as the current stage, the first two as finished, and the remaining
  three as pending

#### Scenario: A retrying job renders as pending

- **WHEN** a customer job has failed an attempt and the queue has scheduled another
- **THEN** the stage's failed count is unchanged and the job is shown among the pending ones, so a
  transient attempt is never presented to the operator as a failure

### Requirement: Progress is polled and the poll does not outlive the screen

The run screen SHALL keep its view current by polling the run, its stages and its errors on a fixed interval, and that poll SHALL stop when the operator leaves the screen, when the run can no longer advance, and while the browser tab is hidden.

Each read is its own request; the panel introduces no request batching. A run in `COMPLETED`,
`FAILED` or `CANCELLED` can no longer advance, and that is known from the run alone.

`COMPLETED_WITH_ERRORS` SHALL NOT be judged from the run state, because the engine keeps a run in
that state while a retried customer is being re-processed — the retry writes the stage counters, not
the state. The screen SHALL therefore read the counters it already fetches: a run in that state is at
rest only when no stage reports a pending job AND an unresolved error remains, which is precisely the
case an operator has to act on. A run in that state with no unresolved error left is a run the engine
is about to close, and the screen SHALL follow it for a bounded number of ticks rather than for as
long as it stays open.

#### Scenario: Leaving the screen stops the poll

- **WHEN** an operator navigates away from the run screen while the run is in progress
- **THEN** no further read is issued for that run

#### Scenario: A terminal run stops being polled

- **WHEN** a run reaches `COMPLETED`, `FAILED` or `CANCELLED`
- **THEN** the poll stops, the final counters stay on screen, and no further read is issued

#### Scenario: A run with errors is at rest until there is something to watch

- **WHEN** a run is in `COMPLETED_WITH_ERRORS`, no stage reports a pending job and an unresolved
  error remains
- **THEN** no read is issued, because nothing but an operator can move that run

#### Scenario: A retried customer is followed until it lands

- **WHEN** the operator retries a failed customer and the run stays in `COMPLETED_WITH_ERRORS` while
  the retried job runs
- **THEN** polling continues for as long as a stage reports a pending job, however long that takes,
  and stops once the job has landed and the run is at rest again or has reached a terminal state

#### Scenario: A terminal run stops even when a sibling read keeps failing

- **WHEN** the run reads terminal but one of the tick's other reads fails on every attempt
- **THEN** the poll stops on the first terminal reading, and the screen does NOT report that the
  progress could not be read

#### Scenario: A hidden tab is not polled

- **WHEN** the browser tab holding the run screen is hidden
- **THEN** no read is issued while it stays hidden, and one is issued immediately when it becomes
  visible again

#### Scenario: One failed read does not destroy the view

- **WHEN** a single poll read fails while counters are already on screen
- **THEN** the last successfully read counters remain visible, the screen does not blank, and the
  poll continues

#### Scenario: A persistently failing poll stops instead of repeating forever

- **WHEN** the poll reads fail repeatedly with no success in between
- **THEN** the poll stops after a bounded number of consecutive failures, the screen states that the
  progress could not be read, and the operator is offered an action that restarts it

### Requirement: The operator retries a failed customer from the run screen

The run screen SHALL list the run's unresolved errors, naming for each one the customer, the stage, the attempt count and the error, and SHALL offer a retry action per customer that re-enqueues only that customer (BR-BILLER-011).

A retry that succeeds resolves that error. When it was the run's last unresolved error, the run
reaches `COMPLETED` and the screen reflects it without the operator reloading.

#### Scenario: A failed customer is listed with what failed

- **WHEN** a run has one dead-lettered customer
- **THEN** the error list shows that customer, the stage its job was in, how many attempts it made
  and the error recorded, and offers a retry action for it

#### Scenario: A retry acts on one customer only

- **WHEN** an operator presses retry on one of several failed customers
- **THEN** only that customer is retried, and no other error of the run changes state as a result of
  the press

#### Scenario: A resolved error leaves the list

- **WHEN** a retried customer succeeds
- **THEN** its error is no longer among the unresolved ones, the run's counters advance, and — if it
  was the last unresolved error — the run is shown as completed

#### Scenario: A resolved error is not offered a retry

- **WHEN** an error has already been resolved by a successful retry
- **THEN** it is not listed among the unresolved errors and no retry action is offered for it

### Requirement: A simulated failure is labelled as a demonstration

The error list SHALL label the failure of a customer whose simulated-billing-failure switch is on as simulated, so a demonstration failure is never read as a real billing incident. This extends BR-BILLER-005's labelling obligation from the customer form to the screen that shows the failure it produces.

#### Scenario: A simulated failure carries its label

- **WHEN** the run's error list holds a customer whose simulated-billing-failure switch is on
- **THEN** that error is visibly marked as a simulated demonstration failure, alongside the recorded
  error text

#### Scenario: A real failure carries no such label

- **WHEN** the run's error list holds a customer whose simulated-billing-failure switch is off
- **THEN** that error carries no simulation label

### Requirement: Deleting a billing is confirmed and resolves its run

Deleting a billing SHALL be expressed to the operator as a period and a cycle, SHALL resolve that pair
to its run before acting, and SHALL require an explicit confirmation naming both the period and the
cycle and stating that the deletion is physical and irreversible.

The pair resolves through the run that holds its reservation: at most one run holds a given period and
cycle at a time, so the pair resolves to exactly one run with no ambiguity even though the run history
keeps every earlier released attempt. The screen never picks among several runs by guessing.

#### Scenario: A pair resolves to one run

- **WHEN** an operator asks to delete the billing of a period and cycle that has one cancelled run in
  its history and one run holding the reservation
- **THEN** the deletion is directed at the run holding the reservation, and the cancelled run in the
  history is untouched

#### Scenario: A pair with no reserving run cannot be deleted

- **WHEN** an operator asks to delete the billing of a period and cycle that has never been billed, or
  whose billing was already deleted
- **THEN** the operator is told there is nothing to delete for that pair and no deletion request is
  sent

#### Scenario: The confirmation names the period, the cycle and the consequence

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

#### Scenario: A completed deletion leaves the pair billable again

- **WHEN** an operator confirms the deletion and the backend accepts it
- **THEN** the list refetches, the run reads as cancelled in the history, and the same period and
  cycle can be launched again from the same controls

### Requirement: Every control-plane action is gated by its own permission

Each control-plane action SHALL be offered only to an operator holding that action's permission, and an operator lacking it SHALL NOT be shown a control that would fail.

The launch, the retry and the deletion each carry their own permission, distinct from the run's
read and update permissions. The gate is an affordance, not the authorization boundary: the backend
refuses the operation regardless.

#### Scenario: A read-only operator sees no control plane

- **WHEN** an operator holds the run read permission but none of launch, retry or delete
- **THEN** the runs list renders its table normally and offers no launch control and no delete
  action, and the run screen offers no retry action

#### Scenario: Permissions are gated one by one

- **WHEN** an operator holds the launch permission but not the delete permission
- **THEN** the launch control is offered and the delete action is not

### Requirement: The panel's screens follow the panel's page-header and language conventions

Every screen this capability touches SHALL carry the dashboard page header — an icon, a title and a subtitle — and SHALL render every visible literal through the panel's existing `biller` translation scope, with the Spanish text the panel is delivered in.

No new translation scope and no new loading strategy is introduced; the keys are added to the
bundles the biller screens already load.

#### Scenario: The runs list carries a full page header

- **WHEN** an operator opens the runs list
- **THEN** the header shows the module's icon, its title and a subtitle describing what the screen is
  for, in the same arrangement the dashboard uses

#### Scenario: The run screen carries a full page header

- **WHEN** an operator opens a run
- **THEN** the header shows the module's icon, a title and a subtitle, in that same arrangement

#### Scenario: No raw key reaches the screen

- **WHEN** either screen is opened with the panel in Spanish
- **THEN** every literal the control plane adds renders its Spanish text and no raw `biller.*` key is
  visible

### Requirement: The panel is usable before the demonstration dataset exists

The panel SHALL behave correctly against an empty customer master and against a run that processed zero customers, presenting the emptiness explicitly rather than failing, blanking or hanging.

The demonstration dataset does not exist yet, so this is the state the screen is first exercised in.

#### Scenario: A zero-customer run completes legibly

- **WHEN** a run is launched with no customer in the selected cycle and reaches completion
- **THEN** the stepper shows every stage finished with zero jobs, the error list is empty and says
  so, and the polling stops as it would for any completed run

#### Scenario: An empty error list is not an error

- **WHEN** a run has no unresolved error
- **THEN** the error area states that there is none, and no retry action is offered
