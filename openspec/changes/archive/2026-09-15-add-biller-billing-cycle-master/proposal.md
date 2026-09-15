## Why

The billing cycle is a group of customers, but the model stores it as a loose `varchar` code in two
places — `BillerCustomer.billingCycle` and `BillerBillingRun.cycle` — matched by string equality. No
master row exists, no foreign key constrains the value, and nothing validates it.

That omission is not cosmetic. `biller_billing_period` holds one row per period with a UNIQUE index
on `period` alone, so a single cycle can hold a month. Billing `202607/C01` makes `202607/C02`
unlaunchable until the first one is physically deleted. The requirements interview
(`.backlog/docs/beep-and-drive/transcripcion_toma_requisitos.vtt`, 29:31) records the opposite
reality: production runs several billing cycles inside the same month, the largest one issuing about
200.000 invoices. The proof of concept collapsed that to one cycle, and the PRD wrote the collapse
down as a rule.

## What Changes

- **NEW** `biller/billing-cycle` module with the `BillerBillingCycle` aggregate: unique `code`,
  `name`, `isActive`. A boot seeder creates `C01` and `GENERAL` when missing, following the
  `BillerTariffSeeder` precedent.
- **BREAKING** `BillerCustomer.billingCycle` (`varchar(8)`, nullable) becomes
  `BillerCustomer.billingCycleId`, a mandatory many-to-one to the master. Customers with no cycle
  migrate to `GENERAL`.
- **BREAKING** `BillerBillingRun.cycle` (`varchar(8)`) becomes `BillerBillingRun.billingCycleId`, a
  mandatory many-to-one to the master.
- **NEW** `BillerBillingRun.reservedPeriod` (`char(6)`, nullable) carries the month reservation,
  with a composite unique index over `(reservedPeriod, billingCycleId)` declared through
  `indexFields`. Postgres skips rows whose indexed value is NULL, so failed and cancelled runs of the
  same period and cycle coexist in the history while exactly one run holds the reservation.
- **BREAKING** the `biller/billing-period` module is removed in full — its YAML, its module locks,
  its backend module, its six seeded permissions, its relations entry, its frontend module, its
  navigation entry and its route. A migration drops the `biller_billing_period` table.
- The launch handler reserves the pair instead of the period, and still distinguishes *in progress*
  from *already billed* — now read from the holding run's state rather than from `billedAt`.
- The cancel handler stops releasing by `period` (today it deletes every registry row of the month,
  which would release another cycle's reservation) and releases only the cancelled run's own
  reservation.
- The launch validates its cycle before reserving anything: an unknown or inactive cycle is refused,
  so no run is created that selects zero customers and then holds the pair as billed.
- Cancelling a billing returns to pending only the charges its OWN run consumed, scoped through that
  run's invoices. Scoping by the period window alone was correct only while one run could hold a
  month, and would otherwise un-bill a sibling cycle's charges while its invoices still stand.
- The `CYCLE` worker selects its population through the cycle foreign key instead of string
  equality.
- The panel resolves a month's state from the reserving run, and its cycle dropdown reads the master
  instead of deriving the distinct values found in the customer master.
- `cliter/biller/CONTEXT.md` decision **D16** is corrected: it states that the YAML grammar indexes
  one property at a time, which `indexFields` has since made false.
- The PRD (`.backlog/docs/beep-and-drive/PRD_Facturador_BipDrive_PoC.md`, §5.4.3 and §5.4.4) is
  corrected to record the reservation by period and cycle and the removal of the period registry.

## Capabilities

### New Capabilities

None. The cycle master belongs to the existing master-data capability, and the reservation belongs
to the existing billing-run capability.

### Modified Capabilities

- `biller-master-data`: the bounded context gains a seventh master aggregate; the customer's billing
  cycle becomes a mandatory foreign key with a seeded default; the seeded permission set changes.
- `biller-billing-run`: the vigent-run invariant moves from the period to the pair period + cycle and
  from a registry row to a nullable column with a composite unique index; the already-billed refusal
  moves to the same pair; deleting a month releases only its own cycle.
- `biller-billing-control-panel`: the cycle dropdown reads the cycle master; the month's state is
  resolved from the reserving run; the delete confirmation names the cycle alongside the period.

## Business rules affected

- `BR-BILLER-009` — **deroga**. The vigent-run unit stops being the period and becomes the pair
  period + cycle, and the mechanism stops being a registry row.
- `BR-BILLER-010` — **deroga**. The already-billed refusal moves to the same pair.
- `BR-BILLER-027` — **deroga**. The delete confirmation must name the cycle alongside the period.
- `BR-BILLER-014` — **mantiene**. Idempotency stays `(runId, customerId, period)`: a `runId` already
  belongs to exactly one cycle, so the key needs no new component.
- `BR-BILLER-018` — **mantiene**. Cancelling returns the charges *that run* consumed, which is
  already per-run wording and stays correct per cycle.
- `BR-BILLER-004` — **mantiene**. The new cycle seeder follows its per-row presence-checked
  precedent without changing it.

### Nuevas

- `BR-BILLER` en `biller/billing-run` — Una ejecución vigente por pareja de periodo y ciclo: la
  reserva vive en la propia ejecución y se libera vaciándola
- `BR-BILLER` en `biller/billing-run` — Una pareja de periodo y ciclo ya facturada no se reprocesa;
  hay que borrar esa facturación primero
- `BR-BILLER` en `biller/billing-run` — Borrar la facturación exige una confirmación explícita que
  nombre el periodo y el ciclo
- `BR-BILLER` en `biller/billing-cycle` — El ciclo de facturación es un maestro y todo cliente
  pertenece exactamente a uno; los clientes sin ciclo asignado pertenecen a `GENERAL`

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. Every generated file this change touches is edited in place and
  reconciled through its `.origin` proposal; no shadow module is introduced.
- `HR-ACL-001` — COMPLY. The frontend reads `BillerBillingCycle` from the canonical `@api/graphql`
  types; no `as unknown as` double cast is introduced.
- `HR-BARRELS-002` — COMPLY. The change adds no `@bridges` module; the cycle master is consumed
  inside its own bounded context.
- `HR-BARRELS-004` — COMPLY. New imports resolve through module or public sub-barrels, not deep
  paths.
- `HR-FLOWS-001` — COMPLY. The launch and cancel handlers stay single composite handlers with
  barrel-and-spread wiring; this change edits them rather than adding a parallel flow.
- `HR-PERSISTENCE-001` — COMPLY. No new persistence delta computation is introduced; the reservation
  is written through the existing update services.
- `HR-MODES-001` — COMPLY. The change stays in solution mode and touches no file under
  `packages/cli/`.

## Impact

**Schema (`cliter/biller/`)**: new `billing-cycle.aurora.yaml`; `customer.aurora.yaml` and
`billing-run.aurora.yaml` modified; `billing-period.aurora.yaml` and both of its module locks
deleted; `CONTEXT.md` updated, including decision D16.

**Backend (`backend/src/@app/biller/`)**: new generated `billing-cycle` module plus its seeder; the
`billing-period` module deleted along with its entries in `index.ts`, `biller.relations.ts` and the
six permissions in `biller.seed.ts`; `biller-launch-billing-run-billing-run.handler.ts`,
`biller-cancel-billing-run-billing-run.handler.ts`, `biller-billing-run-rollup.service.ts` and
`biller-cycle-worker.ts` modified.

**Database**: one migration adds `biller_billing_cycle` and `biller_billing_run.reserved_period` with
its composite unique index, backfills both foreign keys from the existing codes, and drops
`biller_billing_period`. The unique index must keep Postgres's default `NULLS DISTINCT` behaviour —
`NULLS NOT DISTINCT` would collapse every released reservation into one collision and allow a single
month to be billed in the whole history.

**Frontend (`frontend/src/app/domains/admin/apps/biller/`)**: new generated `billing-cycle` module;
the `billing-period` module, its navigation entry and its route deleted;
`billing-run-control.service.ts` modified (`findPeriodRegistry` and `resolveDistinctCycles`
replaced).

**Documents**: the PRD under `.backlog/docs/beep-and-drive/` is corrected in a separate interactive
step, because `.backlog/` is a path the dispatcher refuses.

**Backlog**: task `T-87`.
