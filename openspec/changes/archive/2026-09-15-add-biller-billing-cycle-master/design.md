## Context

See `proposal.md` — Why. The constraints that shape the approach:

- The reservation is enforced today by `biller_billing_period`, one row per period with
  `uniqueIndex('biller_billing_period_period')`. Four call sites write it: the launch handler creates
  it, `BillerBillingRunRollupService.completeRun()` stamps `billedAt`, `failRun()` deletes it by
  `currentBillingRunId`, and the cancel handler deletes it **by `period`** — which already releases a
  sibling cycle's row the moment more than one exists.
- Every aggregate in this bounded context is generated from its `*.aurora.yaml` (decision D1 of
  `blueprint/biller/CONTEXT.md`). The schema is the source of truth; the generator produces the module.
- Invoice numbering reads a global Postgres sequence (`biller_invoice_number_seq`), and the PRD fixes
  it as a single correlative series. Cycles share it.
- The delivered dataset has every customer on `C01`, so the data migration has exactly one real code
  to map plus the empty case.

## Goals / Non-Goals

**Goals:**

- Make the billing cycle a first-class master with referential integrity on both sides.
- Scope the vigent-run and already-billed invariants to the pair period + cycle, enforced by the
  database, not only by a handler read.
- Remove the period registry rather than widen it.

**Non-Goals:**

- Per-cycle invoice series. The PRD fixes one global correlative series and this change does not
  touch it.
- A calendar on the cycle (issue date, charge date, periodicity). No source documents one; the
  calendar belongs to the period.
- Any change to `packages/cli/` or to the generation contract. Solution mode, per `HR-MODES-001`.

## Decisions

### D1 — The reservation lives on the run, not in a separate table

The reservation becomes `BillerBillingRun.reservedPeriod` (`char(6)`, nullable) plus the existing
cycle reference. A run holds the pair while the column is filled and releases it by emptying it.

*Alternatives considered.*

- **A period master with a bridge table of reservations.** Rejected. A period is a value, not an
  entity: `202607` carries no name, no state and no attribute a row would add. The bridge table would
  be today's `billing-period` with one more column, so it keeps a whole module alive to store a flag
  that fits in a column of the row that owns the invariant.
- **Widen `billing-period`'s unique index to (period, cycle).** Rejected. It is the smaller diff, but
  it entrenches a registry whose only job is the flag, and it leaves the "N runs of a month" relation
  derived from string equality anyway. Correctness decides over inertia.

The trade-off is a duplicated period value: `period` (the data, never emptied) and `reservedPeriod`
(the claim, emptied on release). Accepted deliberately — the claim must be able to disappear while
the data must not, so one column cannot serve both.

### D2 — The unique index is composite and declared with `indexFields`

`indexFields` on the reservation property, listing `reservedPeriod` and `billingCycleId`, emits
`uniqueIndex(...).on(table.reservedPeriod, table.billingCycleId)`. Measured against a live module:
`blueprint/tools/custom-field-option.aurora.yaml:31-37` produces exactly that shape in its generated
`.schema.ts`.

This **corrects decision D16 of `blueprint/biller/CONTEXT.md`**, which states that the YAML grammar
indexes one property at a time and that a composite index must therefore be a synthetic concatenated
column. That was true when `invoice.idempotencyKey` was written; `indexFields` has since made it
false. Correcting D16 is part of this change, so the next reader of that file does not re-derive the
synthetic-column workaround.

`invoice.idempotencyKey` itself is NOT migrated to `indexFields` here — it works, it is cited by
`BR-BILLER-014`, and rewriting a correct unique key is scope this change did not ask for.

### D3 — The index must keep `NULLS DISTINCT`

Postgres's default treats each NULL as distinct, which is the entire mechanism: released runs do not
collide. `NULLS NOT DISTINCT` would collapse every released run of a cycle into one collision and
allow a single month to be billed in the whole history. The migration must not add that clause, and a
test asserts that two released runs of the same pair coexist.

### D4 — The two refusal messages are read from the reserving run's state

Today `billedAt` on the registry row separates *in progress* from *already billed*. With the registry
gone, the launch reads the run that holds the pair and branches on its state: a non-terminal state is
*in progress*; `COMPLETED` or `COMPLETED_WITH_ERRORS` is *already billed*. `FAILED` and `CANCELLED`
never hold a reservation, so they cannot be read here.

The read stays for the message only. The composite unique index is what makes the invariant true
under a race, exactly as the period index does today.

### D5 — `billing-period` is removed entirely, not left empty

Its YAML, both module locks (`blueprint/biller/.locks/back` and `/front`), its backend module, its six
seeded permissions in `biller.seed.ts`, its entry in `biller.relations.ts` and `index.ts`, its
frontend module, its navigation entry and its route all go. A generated module left in place with no
writer is a shadow the next reader has to disprove.

`HR-CODEGEN-001` is honoured: the generated files that remain are edited in place and reconciled
through `.origin`; nothing is shadowed by a parallel hand-written module.

### D6 — The cycle reference is mandatory, and `GENERAL` absorbs the orphans

A nullable cycle means a customer no run ever selects. Making it mandatory needs a destination for
today's nulls, which is the `GENERAL` cycle the seeder creates beside `C01`. The seeder follows
`BR-BILLER-004`'s per-row presence check: create what is missing, never touch what exists, log and
continue on failure.

### D7 — Business rules: derogate and succeed, do not amend

`BR-BILLER-009`, `BR-BILLER-010` and `BR-BILLER-027` are derogated and replaced by successors with new
identifiers, per the catalog's lifecycle (a rule is modified by derogating it and writing a new one;
identifiers are never reused). The change also declares a new rule for the cycle master itself. The
alternative — an exception coexisting with each original — was rejected with the developer in
session: the originals are not narrowed by an exception, their unit of enforcement changes, which is a
different rule.

`BR-BILLER-014` (idempotency) and `BR-BILLER-018` (charges return to pending on cancel) are untouched:
both are already scoped per run, and a run belongs to exactly one cycle.

### D8 — The frontend reads the master instead of deriving it

`resolveDistinctCycles` scans the customer master and projects its distinct cycle codes. With a master
table that read is both wrong (it cannot see a cycle with no customers yet) and wasteful. It is
replaced by a paginated read of the active cycles. `findPeriodRegistry` is replaced by a read of the
run that holds the pair.

`HR-ACL-001` is honoured: the panel types come from `@api/graphql`; no double cast is introduced.

### D9 — Test strategy and runner

Runner: `pnpm --filter aurora-back test -- biller` (Jest, scoped by path fragment).

Hand-written logic in this change is the launch handler, the cancel handler, the rollup service, the
cycle worker and the new seeder. Each is developed test-first, red before green:

- Launch: same pair refused in progress, same pair refused already billed, sibling cycle accepted,
  released pair accepted again.
- Cancel: releases only its own run's reservation; a sibling cycle's reservation survives.
- Rollup: `failRun` empties the reservation; `completeRun` keeps it.
- Cycle worker: population filtered by the cycle foreign key.
- Seeder: creates what is missing, leaves an edited row alone, recreates a deleted one.

The concurrency scenario ("two simultaneous launches produce one run") is asserted against the
database constraint, not against a mocked repository — a mock cannot reproduce the index that makes
the claim true.

Frontend specs cover the cycle dropdown's three master states and the delete confirmation naming both
period and cycle.

## Risks / Trade-offs

- **The migration drops a table that still holds live state** → Write the reservation onto the runs
  BEFORE the drop, inside the same migration: for every registry row, set the holding run's
  `reserved_period` to that row's `period`. A run whose registry row was already deleted (failed or
  cancelled) correctly ends with a NULL.
- **Two sources of the period on one row** (`period` and `reserved_period`) can drift if a later
  writer sets one without the other → Only the launch fills the reservation, and only the rollup and
  cancel paths empty it. The tests assert that a filled reservation always equals its run's `period`.
- **`NULLS NOT DISTINCT` silently breaks everything** → D3 plus a regression test that two released
  runs of the same pair can coexist.
- **Regenerating the modules overwrites hand-written code in the bounded context** → Run the generator
  per module and reconcile the `.origin` files it leaves, per `HR-CODEGEN-001`. The four modified
  handlers are hand-written files inside generated modules and must survive the regeneration.
- **The demonstration dataset has one cycle** → The sibling-cycle scenarios have no dataset behind
  them. They are covered by tests that create a second cycle, not by the delivered fixtures.
- **The PRD contradicts the new invariant** → It is corrected in the same effort, in a separate
  interactive step, because `.backlog/` is a path the dispatcher refuses.

## Migration Plan

One migration, in this order:

1. Create `biller_billing_cycle`.
2. Insert the `C01` and `GENERAL` rows with their fixed identifiers (the seeder is idempotent
   afterwards, but the backfill in step 4 needs the rows to exist now).
3. Add `biller_customer.billing_cycle_id` and `biller_billing_run.billing_cycle_id`, both nullable for
   the moment.
4. Backfill both from the existing codes: match `billing_cycle` / `cycle` to a cycle `code`; map NULL
   and empty to `GENERAL`.
5. Make both columns `NOT NULL`, then drop `biller_customer.billing_cycle` and
   `biller_billing_run.cycle`.
6. Add `biller_billing_run.reserved_period` and backfill it from `biller_billing_period`: each
   registry row's `period` goes onto the run it points at.
7. Create the composite unique index over `(reserved_period, billing_cycle_id)` with default NULL
   semantics.
8. Drop `biller_billing_period`.

**Rollback**: the migration is not reversible without data loss — step 8 destroys `billedAt`, whose
information survives only as the reserving run's state. Roll back by restoring a database snapshot
taken before the deploy. This is a proof of concept with reproducible data, and step 6 is what makes
the forward path lossless.

## Open Questions

- The invoice number's `MMAA` suffix does not carry the cycle, so two cycles of the same month produce
  numbers that differ only in their sequence part. The PRD marks the number format as "to confirm with
  the client" and this change does not alter it. Whether the client wants the cycle visible in the
  number is a question for them, answerable later without touching these specs.
