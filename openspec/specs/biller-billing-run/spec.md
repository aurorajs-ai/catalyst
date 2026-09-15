## Purpose

Defines the monthly billing run of the `biller` bounded context: the execution model that turns a
period into invoices — its state machine, its six queue stages and their counters, its per-customer
failure and retry semantics, its idempotency, the runtime parameters it freezes, the invoice numbering
it assigns, and the physical reversal that makes a month billable again.

## Requirements

### Requirement: A billing run is the unit of execution

Launching the billing of a period SHALL create exactly one billing run, identified by its own id, and every stage job, invoice, invoice line, error record and remittance produced by that launch SHALL carry that run id.

The run records the period as `AAAAMM`, the billing cycle, who launched it, the counters of customers
total, processed and failed, its timestamps, and — when it fails — the reason.

#### Scenario: A launch creates one run

- **WHEN** an operator launches the billing of `202607` for cycle `C01`
- **THEN** exactly one billing run is created with period `202607`, cycle `C01`, state `CREATED`, the launching account recorded, and a creation timestamp

#### Scenario: Everything the run produces carries its id

- **WHEN** a run for `202607` completes having produced invoices, lines and a remittance
- **THEN** every one of those records references that run id, so a read filtered by the run id returns the complete output of that launch and nothing else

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

### Requirement: The run walks a single state machine

A billing run SHALL be in exactly one of `CREATED`, `VALIDATING`, `IN_PROGRESS`, `COMPLETED`, `COMPLETED_WITH_ERRORS`, `FAILED` or `CANCELLED`, and SHALL only move between them along the transitions this requirement declares.

`CREATED` moves to `VALIDATING`. `VALIDATING` moves to `IN_PROGRESS` when the period is free and the
validation stage succeeds, or to `FAILED` when the period is already billed or the validation stage
fails. `IN_PROGRESS` moves to `COMPLETED` when every stage closes with no dead-lettered job, or to
`COMPLETED_WITH_ERRORS` when one or more jobs are dead-lettered. `COMPLETED_WITH_ERRORS` moves to
`COMPLETED` when no unresolved error remains. Any run that has reached `COMPLETED` or `COMPLETED_WITH_ERRORS` moves to `CANCELLED` when the period is
deleted. `FAILED` and `CANCELLED` are terminal.

#### Scenario: A clean run reaches completed

- **WHEN** a run is launched for a free period and every stage closes with no dead-lettered job
- **THEN** the run's state reads `CREATED`, then `VALIDATING`, then `IN_PROGRESS`, and finally `COMPLETED`, and its finish timestamp is set

#### Scenario: A dead-lettered customer ends the run with errors

- **WHEN** a run processes seven customers and one of them dead-letters
- **THEN** the run reaches `COMPLETED_WITH_ERRORS`, not `FAILED`, and the six remaining customers keep their invoices

#### Scenario: Validation failure never reaches in progress

- **WHEN** the validation stage of a run fails
- **THEN** the run moves from `VALIDATING` to `FAILED`, its failure reason is recorded, and no customer stage job is ever enqueued

#### Scenario: A terminal state does not move again

- **WHEN** a request would move a `FAILED` or `CANCELLED` run to any other state
- **THEN** the request is refused and the run keeps its terminal state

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

#### Scenario: A failed run releases its pair only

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

#### Scenario: Re-billing a completed pair is refused

- **WHEN** an operator launches `202607` for `C01` after a run for that pair reached `COMPLETED`
- **THEN** the launch is refused, the message names the period and the cycle as already billed and
  points at deletion, no new run is created, and the existing invoices are untouched

#### Scenario: Re-billing a pair completed with errors is refused too

- **WHEN** an operator launches `202607` for `C01` after a run for that pair reached
  `COMPLETED_WITH_ERRORS`
- **THEN** the launch is refused for the same reason, because a pair completed with errors is billed
  for the customers that succeeded and is completed by retry, never by re-billing the whole pair

#### Scenario: A billed pair does not block its sibling cycles

- **WHEN** an operator launches `202607` for `C02` after a run for `202607` and `C01` reached
  `COMPLETED`
- **THEN** the launch is accepted, because the refusal is scoped to the pair and not to the period

### Requirement: The run walks six queue stages

A billing run SHALL walk the stages `SYNC`, `CYCLE`, `CUSTOMER`, `INVOICE`, `PDF` and `REMITTANCE` in that order, each backed by its own queue, and SHALL record one stage row per run and stage. This implements CA-1 of the product definition.

Each stage row carries the count of jobs total, completed, failed and pending, plus its start and end
timestamps.

#### Scenario: A launch walks the chain to a remittance

- **WHEN** a run is launched for a period with billable customers
- **THEN** the six stages start and finish in order, and the run ends with invoices and a remittance record attributed to it

#### Scenario: Every stage has a row from the moment it starts

- **WHEN** a run is `IN_PROGRESS` and the customer stage has begun
- **THEN** a stage row exists for each stage already started, with its start timestamp set and its end timestamp null while it is running

### Requirement: Stage counters are the panel's data source

Stage counters SHALL be the authoritative progress record of a run, persisted in the database rather than derived from the queue backend, and SHALL be readable by a client polling the run and its stages.

A job counts as failed only once it has exhausted its retries. The step a run is currently on is the
first stage with a start timestamp and no end timestamp.

#### Scenario: Progress is readable while the run is in flight

- **WHEN** a client reads a run and its stages while five of seven customers have been processed and one has dead-lettered
- **THEN** the customer stage reports seven jobs total, five completed, one failed and one pending, so a progress line can render "5/7 · 1 failed" without consulting the queue backend

#### Scenario: A retrying job is not yet a failure

- **WHEN** a customer job has failed once and the queue backend has scheduled another attempt
- **THEN** the stage's failed count is unchanged and the job is still counted as pending

#### Scenario: Counters survive a queue backend restart

- **WHEN** the queue backend loses its data and a completed run is read afterwards
- **THEN** the run, its stage counters, its errors and its invoices are unchanged, because they are held in the database and not in the queue backend

#### Scenario: Concurrent completions are not lost

- **WHEN** several customer jobs of the same run complete at the same instant
- **THEN** the stage's completed count reflects every one of them, with no completion lost to a concurrent update

### Requirement: A failing customer does not invalidate the month

A job that exhausts its retries SHALL be recorded as an error against its run, with its stage, the customer it was processing, the queue job id, the number of attempts and the error, and the run SHALL continue processing every other customer. This implements CN-9 and CA-10 of the product definition.

#### Scenario: One customer dead-letters and the rest are billed

- **WHEN** one of seven customers fails every attempt of its customer job
- **THEN** an error record is created naming that customer, its stage, its job id, its attempt count and its error; the other six customers are invoiced; and the run reaches `COMPLETED_WITH_ERRORS`

#### Scenario: An intermediate attempt is not an error record

- **WHEN** a customer job fails an attempt but has attempts remaining
- **THEN** no error record is created and the job is retried with the configured backoff

#### Scenario: The simulated failure switch dead-letters its customer

- **WHEN** a customer whose simulated-billing-failure switch is on is processed by a run
- **THEN** that customer's job exhausts its retries and is recorded as an error, and every other customer of the run is billed normally

### Requirement: A customer is retried inside its own run

Retrying a failed customer SHALL re-enqueue only that customer's job with the same run id, SHALL NOT create a new run, and on success SHALL mark the error resolved and update the run's counters. This implements the partial-failure rules of the product definition and CA-19.

When no unresolved error remains, the run moves from `COMPLETED_WITH_ERRORS` to `COMPLETED`.

#### Scenario: A retry reuses the run id

- **WHEN** an operator retries the failed customer of a run
- **THEN** exactly one customer job is enqueued, carrying the same run id, and no other customer of that run is reprocessed

#### Scenario: A successful retry closes the run

- **WHEN** the retried customer succeeds and it was the only unresolved error of the run
- **THEN** its error record is marked resolved with a retry timestamp, the invoice is attributed to the same run, and the run moves to `COMPLETED`

#### Scenario: Clearing the simulated failure makes the retry succeed

- **WHEN** an operator turns off the simulated-billing-failure switch of a dead-lettered customer and retries it
- **THEN** the customer is billed normally within the same run

### Requirement: A relaunch never duplicates an invoice

A customer SHALL have at most one invoice per combination of run, customer and period, enforced so that re-running the same customer job for the same run and period cannot create a second invoice. This implements CA-9 of the product definition.

#### Scenario: A retried customer that was already invoiced gains no second invoice

- **WHEN** a customer job runs a second time for a run and period in which that customer already has an invoice
- **THEN** no second invoice is created, no additional invoice number is consumed, and the job completes without failing

#### Scenario: The same customer in a different run is invoiced again

- **WHEN** a period is deleted and billed again, producing a new run
- **THEN** the customer is invoiced under the new run, because the uniqueness is scoped to the run, the customer and the period together

### Requirement: A customer with nothing to bill produces no invoice

A customer with no fee, no refund, no transit, no service and no pending charge in the period SHALL produce no invoice, no invoice number and no remittance entry, and SHALL still be counted by the run as processed. This implements CN-11 and CA-24 of the product definition.

#### Scenario: Nothing to bill means no invoice at all

- **WHEN** a run processes a customer with no billable item in the period
- **THEN** no invoice row is created, no invoice number is consumed, no remittance entry references that customer, and the run's processed count includes it

#### Scenario: The run distinguishes processed from invoiced

- **WHEN** a run processes seven customers of which one has nothing to bill
- **THEN** the run reports seven customers processed and six invoices created, so a reader can tell the two apart

### Requirement: An invoice with a negative total is marked for refund

An invoice whose total is negative SHALL be issued with the same series and numbering as any other invoice, SHALL be flagged as pending refund, and SHALL be excluded from the run's remittance. This implements CN-12 and CA-25 of the product definition.

#### Scenario: A negative invoice keeps the series

- **WHEN** the lines of a customer's period sum to a negative total
- **THEN** an invoice is issued with a number from the same sequence and format, its refund flag set

#### Scenario: A negative invoice is not collected

- **WHEN** the remittance stage of that run collects the invoices to charge
- **THEN** the refund-flagged invoice is not among them, and the remittance total excludes it

### Requirement: The invoice number is assigned by the backend

Every invoice SHALL carry a unique number composed of the prefix, a zero-padded ten-digit sequential value and the month and year of the billed period, and no client SHALL be able to set or change it.

The sequential value is monotonic across the whole installation. The period suffix is derived from the
period being billed, not from the date on which the run happens to execute.

#### Scenario: The suffix follows the billed period, not the run date

- **WHEN** a run for period `202607` is launched in September
- **THEN** every invoice it produces carries the suffix for July of that year, because the suffix comes from the billed period

#### Scenario: Two invoices never share a number

- **WHEN** a run invoices several customers concurrently
- **THEN** every invoice number is distinct, and a write that would repeat one is refused

#### Scenario: A client cannot supply the number

- **WHEN** a create or update payload carries the invoice number
- **THEN** the write is rejected naming that field, because only the backend assigns it

### Requirement: Billing parameters are runtime configuration frozen onto the run

The VAT rate, the VAT rounding mode, the payment due days, the invoice number format and the proration base SHALL be runtime configuration readable and editable without a redeploy, SHALL exist from the first boot with a description, and SHALL be captured onto the run when it is launched so every customer of that run computes under the same rules.

An operator's edit of a parameter value survives a restart; a boot never overwrites a value an operator
has set.

#### Scenario: The parameters exist from the first boot

- **WHEN** the application boots against a database that has never held these parameters
- **THEN** the five keys exist, each with its description, ready for an operator to fill in

#### Scenario: An operator's value survives a restart

- **WHEN** an operator sets the VAT rate and the application is restarted
- **THEN** the value the operator set is still there, unchanged by the boot

#### Scenario: A parameter change mid-run does not split the month

- **WHEN** a parameter is edited while a run is in progress
- **THEN** every customer of that run still computes under the values captured at launch, and the run records which values it used

### Requirement: Deleting a billing reverts it physically and cancels its run

Deleting a billing SHALL physically remove that run's invoices, invoice lines and remittance, SHALL
return to pending every charge the run had consumed, SHALL move the run to `CANCELLED` while keeping
it in the history, and SHALL release the reservation of that run alone, so its period and cycle pair
can be billed again. Releasing SHALL NOT touch any other cycle's reservation for the same period.
This implements CN-8 and CA-14 and CA-20 of the product definition.

#### Scenario: The pair becomes billable again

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

### Requirement: The remittance is generated with what is available

The remittance SHALL be produced from the collectible invoices available when the invoice stage closes, SHALL be recorded as generated, and SHALL be flagged partial when the run had dead-lettered jobs. A run MAY hold more than one remittance: once one has been sent, a later retried invoice is collected into a new remittance for the same run rather than into the sent one. This implements CA-19 and CA-28 of the product definition.

A customer retried successfully while a remittance of the run is still generated has its invoice
incorporated into that remittance. Once every remittance of the run has been sent, a retried
invoice can no longer join any of them, so a new remittance is produced for the same run instead.

#### Scenario: A run with failures produces a partial remittance

- **WHEN** the invoice stage of a run closes with one customer dead-lettered
- **THEN** a remittance is recorded covering the invoices that exist, flagged partial, and the run does not wait for the failed customer

#### Scenario: A retried invoice joins the open remittance

- **WHEN** the dead-lettered customer is retried successfully and one of the run's remittances is still generated
- **THEN** its invoice is incorporated into that remittance rather than producing a second one

#### Scenario: A retried invoice after the remittance was sent produces a new one

- **WHEN** the dead-lettered customer is retried successfully after every remittance of the run has been sent
- **THEN** a new remittance is created for the same run, the retried invoice is incorporated into it, and the sent remittance is left unchanged

### Requirement: The calculator is the pipeline's only pricing seam

The pipeline SHALL take every amount on an invoice from one calculation over a period's gathered data, so that changing how invoices are priced changes no state, no stage, no counter, no number and no reversal behaviour of the run.

The run gathers a customer's devices, transits, services and pending charges for the period, hands
them to the calculation once, and persists what comes back. Nothing else in the pipeline computes an
amount, and the calculation reads nothing else — no repository, no queue, no clock and no
configuration, only the parameters frozen on the run (implements BR-BILLER-012). Whether the
calculation prices a period or declines to (see the `biller-calculation-rules` capability), the run's
observable behaviour is the same.

#### Scenario: Implementing the calculator changes no pipeline behaviour

- **WHEN** the calculator is replaced by one that computes real amounts
- **THEN** the states, the stages, the counters, the numbering, the idempotency and the deletion behave exactly as specified here, because the calculator is a single seam consuming a period's data and returning a draft

#### Scenario: The pipeline computes no amount of its own

- **WHEN** a run produces an invoice for a customer
- **THEN** every total and every line amount on that invoice came from the one calculation over that customer's period, and no stage of the pipeline derived, adjusted or re-rounded any of them

#### Scenario: A period with no priceable content still walks the whole chain

- **WHEN** a run is launched for a period in which some selected customers produce no invoice
- **THEN** the run still reaches a terminal completed state with every stage closed, and those customers are counted as processed, because declining to price a customer is a normal outcome of the seam rather than a failure
