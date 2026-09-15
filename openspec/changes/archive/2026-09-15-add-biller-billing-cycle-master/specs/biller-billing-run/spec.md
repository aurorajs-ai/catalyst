## ADDED Requirements

### Requirement: A run bills one period for one cycle

A billing run SHALL reference its billing cycle through the cycle master, never through a free code,
and SHALL bill exactly the customers that belong to that cycle.

#### Scenario: The population comes from the cycle reference

- **WHEN** the `CYCLE` stage of a run selects its population
- **THEN** it selects the active customers whose billing-cycle reference equals the run's own, and no
  customer of another cycle is included

#### Scenario: A run cannot be created without a cycle

- **WHEN** a run is created with no billing cycle
- **THEN** the write is rejected, because the reference is mandatory

### Requirement: A launch validates its cycle before reserving anything

A launch SHALL refuse a cycle that does not exist and a cycle that is not active, before creating the
run and before taking the reservation.

Without this check a launch against an unknown or deactivated cycle creates a run that selects zero
customers, bills nothing, and then holds the period and cycle pair as billed — blocking the pair
behind an empty run.

#### Scenario: A launch against an unknown cycle is refused

- **WHEN** an operator launches a period for a cycle identifier that no cycle row carries
- **THEN** the launch is refused, no run is created, no reservation is taken and no job is enqueued

#### Scenario: A launch against an inactive cycle is refused

- **WHEN** an operator launches a period for a cycle whose active flag is off
- **THEN** the launch is refused for that reason, and no run is created

#### Scenario: A launch against an active cycle proceeds

- **WHEN** an operator launches a free period for an active cycle
- **THEN** the launch proceeds normally and the run takes the reservation

## RENAMED Requirements

- FROM: `### Requirement: One vigent run per period`
- TO: `### Requirement: One vigent run per period and cycle`

- FROM: `### Requirement: An already-billed period is not reprocessed`
- TO: `### Requirement: An already-billed period and cycle is not reprocessed`

- FROM: `### Requirement: Deleting a month reverts it physically and cancels its run`
- TO: `### Requirement: Deleting a billing reverts it physically and cancels its run`

## MODIFIED Requirements

### Requirement: One vigent run per period and cycle

A period and cycle pair SHALL have at most one vigent billing run at a time, and a launch against a
pair that already has one SHALL be refused without creating a second run. Different cycles of the same
period are independent: one of them being billed SHALL NOT refuse the others.

The reservation SHALL live on the run itself, in a nullable period column whose pair with the cycle
reference carries a composite unique index. A run holds the reservation while that column is filled
and releases it by emptying it. The index SHALL keep the database's default behaviour of treating
empty values as distinct, so released runs of the same pair coexist in the history while exactly one
run holds the pair.

The reservation is taken at launch and released only when the run fails or is cancelled. A run that
completes keeps it, which is what makes the pair read as already billed.

#### Scenario: A second launch while one is in progress is refused

- **WHEN** an operator launches `202607` for `C01` while a run for `202607` and `C01` is still
  `VALIDATING` or `IN_PROGRESS`
- **THEN** the launch is refused with a conflict naming the period, the cycle and the run already in
  progress, and no second run is created

#### Scenario: Another cycle of the same period is accepted

- **WHEN** an operator launches `202607` for `C02` while a run for `202607` and `C01` is still in
  progress
- **THEN** the launch is accepted and creates a run, because the pair is free

#### Scenario: A failed run releases the period

- **WHEN** a run for `202607` and `C01` reaches `FAILED`
- **THEN** its reservation is emptied, a new launch for `202607` and `C01` is accepted and creates a
  new run, and any reservation held for `202607` by another cycle is untouched

#### Scenario: Two simultaneous launches produce one run

- **WHEN** two launches for the same free period and cycle are submitted at the same instant
- **THEN** exactly one of them creates a run and the other is refused, because the composite unique
  index rejects the duplicate

#### Scenario: The history keeps every released attempt of a pair

- **WHEN** a period and cycle pair has one failed run, one cancelled run and one vigent run
- **THEN** all three runs are readable, only the vigent one carries the reservation, and the two
  released ones coexist without colliding on the index

### Requirement: An already-billed period and cycle is not reprocessed

A launch against a period and cycle pair already billed SHALL be refused with a message telling the
operator that the pair is already billed and must be deleted first, and SHALL NOT enqueue any job.
This implements CN-8 of the product definition.

#### Scenario: Re-billing a completed month is refused

- **WHEN** an operator launches `202607` for `C01` after a run for that pair reached `COMPLETED`
- **THEN** the launch is refused, the message names the period and the cycle as already billed and
  points at deletion, no new run is created, and the existing invoices are untouched

#### Scenario: Re-billing a month completed with errors is refused too

- **WHEN** an operator launches `202607` for `C01` after a run for that pair reached
  `COMPLETED_WITH_ERRORS`
- **THEN** the launch is refused for the same reason, because a pair completed with errors is billed
  for the customers that succeeded and is completed by retry, never by re-billing the whole pair

#### Scenario: A billed pair does not block its sibling cycles

- **WHEN** an operator launches `202607` for `C02` after a run for `202607` and `C01` reached
  `COMPLETED`
- **THEN** the launch is accepted, because the refusal is scoped to the pair and not to the period

### Requirement: Deleting a billing reverts it physically and cancels its run

Deleting a billing SHALL physically remove that run's invoices, invoice lines and remittance, SHALL
return to pending every charge the run had consumed, SHALL move the run to `CANCELLED` while keeping
it in the history, and SHALL release the reservation of that run alone, so its period and cycle pair
can be billed again. Releasing SHALL NOT touch any other cycle's reservation for the same period.
This implements CN-8 and CA-14 and CA-20 of the product definition.

#### Scenario: The month becomes billable again

- **WHEN** an operator deletes the billing of `202607` for `C01`
- **THEN** no invoice, invoice line or remittance of that run remains, its reservation is emptied,
  and a new launch for `202607` and `C01` is accepted and creates a new run

#### Scenario: A sibling cycle survives the deletion

- **WHEN** an operator deletes the billing of `202607` for `C01` while a run for `202607` and `C02`
  holds its own reservation
- **THEN** the `C02` run keeps its reservation, its invoices and its state, and a launch for `202607`
  and `C02` is still refused as taken

#### Scenario: The cancelled run stays in the history

- **WHEN** a period and cycle pair with a cancelled run and a later vigent run is read
- **THEN** both runs are returned, the earlier one in state `CANCELLED` with its cancellation
  timestamp, so the history shows every attempt

#### Scenario: Consumed charges return to pending

- **WHEN** a run that had taken one-off charges into its invoices is cancelled
- **THEN** each of those charges is pending again, so the next run for the same pair picks it up and
  reproduces the same result

#### Scenario: Only the charges this run billed return to pending

- **WHEN** a customer's charges of one period were billed by a run of cycle `C01`, the customer was
  then moved to cycle `C02`, a run of `C02` billed that customer's remaining charges of the same
  period, and the `C02` run is cancelled
- **THEN** only the charges the `C02` run billed return to pending; the charges the `C01` run billed
  stay billed, because its invoice still stands and un-billing them would let a later run invoice
  them a second time

#### Scenario: A charge records which run billed it

- **WHEN** a run's customer job takes a one-off charge into an invoice
- **THEN** the charge records that run alongside the moment it was billed, so cancelling resolves
  what to revert by that reference and never by a date window

#### Scenario: A charge billed before the reference existed still returns to pending

- **WHEN** a run is cancelled and some of the charges it billed carry no run reference, because they
  were billed before the column existed
- **THEN** those charges return to pending through the customer and period scope the model used
  before the reference existed, so no charge is left billed with no way back

#### Scenario: The historical scope never reaches a charge another run billed

- **WHEN** the cancelled run's own charges are resolved by customer and period because they carry no
  reference
- **THEN** a charge of the same customer and period that DOES carry a reference to another run is
  left untouched, because a charge that names its run is resolved by that name alone

#### Scenario: Deletion is all or nothing

- **WHEN** the deletion of a billing fails part way through
- **THEN** nothing is deleted, the run keeps its previous state, and its reservation stays as it was

