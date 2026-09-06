## ADDED Requirements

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

## REMOVED Requirements

### Requirement: The pipeline runs before the calculation rules exist

**Reason**: The requirement was transitional by construction. It described a pipeline that produced
structurally complete invoices with an empty line set and zero totals, precisely because no pricing
rule existed yet. This change implements those rules, so its scenario "A run completes with
arithmetically empty invoices" becomes false: a run over billable customers now produces real line
sets and real totals.

**Migration**: The invariant worth keeping is not the emptiness but the seam — the calculator is the
pipeline's single pricing point, so implementing it changes no pipeline behaviour. That invariant is
restated, with the surviving scenario carried over verbatim, as the requirement "The calculator is
the pipeline's only pricing seam" added by this same delta. No behaviour of the run's state machine,
stages, counters, numbering, idempotency or reversal changes; only the amounts on the invoices do.
