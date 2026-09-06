## Context

See `proposal.md` — Why. This section records only the state of the code the approach has to fit,
each item verified in this repository rather than assumed.

**The seam already exists and is genuinely pure.**
`backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts` is an
`@Injectable()` with a zero-argument constructor and one method, `main(input)`. Its co-located
`.spec.ts` pins that purity with six assertions that this change must keep passing: it constructs
with no dependencies (`BillerCalculateInvoiceService.length === 0`), it returns `null` for a customer
with nothing to bill, it returns the documented draft shape, it is deterministic, it does not mutate
its input, and it reads no clock (asserted with fake timers rather than a `Date` spy). Those are the
guardrails, not decoration.

**The contract types are shipped and complete.**
`…/domain/biller-billing-calculation.types.ts` declares `BillerBillingInput` (period, bounds, frozen
parameters, customer, devices with their tariff resolved, transits, services, charges) and
`BillerInvoiceDraft` (`lines`, `netTotal`, `taxTotal`, `grossTotal`, `toRefund`). Every monetary value
is a `string`; `parameters.vatRate` is the single exception and arrives as a `number`
(`…/domain/biller-billing-parameters.types.ts`).

**The worker gathers everything and filters nothing by lifecycle.**
`biller-customer-worker.ts` reads *all* the customer's devices (`where: { customerId: { eq } }`, with
`relations: { tariff: true }` — no status or `deregisteredAt` filter), and windows transits, services
and charges by the period's instant bounds, charges additionally by `billedAt: { isNull: true }`. The
calculator therefore sees deregistered devices, which is exactly what CN-2, CN-4 and CN-10 need.

**The composer already persists whatever the draft returns, in order.**
`…/application/compose/biller-billing-invoice-composer.service.ts` maps each draft line to a
`biller_invoice_line` row with `sort: index`, `deviceId: null`, and `Number(...)` conversions of
`quantity`, `netAmount`, `taxRate` and `grossAmount`. Two consequences bind this change: the **order**
of the draft's `lines` array is the printed order of the invoice, and every amount the calculator
returns passes through a JavaScript number at that boundary.

**One helper for exact arithmetic exists; two operations do not.**
`…/shared/functions/biller-add-amounts.function.ts` (`billerAddAmounts`) parses each value into an
exact integer number of cents by string arithmetic and sums in cents. There is no multiplication and
no division helper. `…/shared/functions/biller-derive-period-bounds.function.ts` is the precedent for
date arithmetic: it builds every bound from string and table arithmetic and never constructs a `Date`,
because the process timezone silently corrupted the result when it did.

**The period is anchored to UTC**, per the previous change's D15b, and this change inherits that
anchor unchanged. A transit at half past midnight on 1 September in Madrid lands on August's invoice.
That is a known, accepted proof-of-concept trade-off with its own recorded follow-up; nothing here
re-opens it.

**There is no demo dataset.** The biller seeder plants bounded contexts, permissions, key-values and
the default tariffs. `biller_customer` is empty, so no run has a customer to price today.

## Goals / Non-Goals

**Goals:**

- Twelve numeric rules that a junior developer can read one at a time and test one at a time, with no
  database, no mocks and no `TestingModule` — the property the seam was shaped for.
- Arithmetic that is exact at the column scale at every step, so no rounding decision is made
  invisibly by a floating-point representation.
- A line set that is byte-identical for the same data on every run, so a fixture can assert it whole.

**Non-Goals:**

- A rule engine, a rule registry or a configurable pipeline. The order of the concepts is fixed by
  the printed invoice's specification; six sequential calls express that better than a mechanism that
  discovers them.
- Anything that changes the pipeline, an aggregate, a schema, a queue or an endpoint.
- The PDF layout. This change decides what the invoice *contains*; how page 1 and page 2 are drawn is
  a later change.
- Loading data. The rules are unit-testable without it, and inventing a seeder here would smuggle a
  data decision into an arithmetic change.

## Decisions

### D1 — One named pure function per rule, composed by `main()` in the fixed order of the six concepts

`main()` reads as the invoice reads: it calls, in order, the function that produces the annual fee
lines, the pay-per-use fee line, the refund line, the toll line, the two service lines and the charge
lines, concatenates what each returned, then totals and taxes the result. Each function lives in its
own file beside the service, takes only what it needs from the input, and returns zero or one line
(zero or many for the charges).

**Rejected: a rule registry or a strategy-object pipeline** — an array of rule objects `main()`
iterates. It buys the ability to reorder or add rules without editing `main()`, and nothing in the
specification wants that ability: the order is normative and the set is closed at six. The project's
"declarative before indirection" rule decides it — a new abstraction must earn its place, and a fixed
sequence of six named calls says what happens; a registry says only that something happens.

**Rejected: one long `main()`** — the twelve rules would share local variables, and a table-driven
test could no longer exercise one rule in isolation, which is the whole reason the seam is pure.

The functions stay **private to the module**: `calculate/index.ts` keeps exporting only
`BillerCalculateInvoiceService`, so nothing outside imports a rule directly and **HR-BARRELS-003** is
honoured by construction. A helper that turns out to be needed by more than one file inside
`billing-run` moves to `shared/functions/`, the placement precedent `billerAddAmounts` and
`billerDerivePeriodBounds` already set.

### D2 — Multiplication and division are exact at the column scale, by the same integer mechanism as addition

`billerAddAmounts` sums in integer cents precisely so a total cannot drift. This change needs two
operations it does not have: a fraction of a fee (the refund's `× unconsumed / 12`) and a rate over a
base (the VAT). Both must be exact at scale 2, and neither may be written as
`Number(a) * Number(b)`.

The mechanism is the same: parse each operand into an exact integer at its own scale (cents for money,
ten-thousandths for a rate), multiply the integers, then divide back to scale 2 with a single,
explicit, half-away-from-zero rounding step — the same rounding `billerAddAmounts` already applies
when a value carries more digits than the column holds. One rounding step, named, at the end.

**Why this is not pedantry.** Routing money through IEEE-754 doubles is how rounding defects enter a
billing engine, and this change is the first that divides. `120.00 / 12` is exact in binary;
`0.21 × 19.96` is not, and `12.34 × 3` already lands at `37.019999999999996`. A cent lost per invoice
is a cent the remittance no longer balances to.

**The one place a JavaScript number is unavoidable is the persistence boundary, and this change must
respect its limit.** The composer writes `Number(line.netAmount)` because the generated
`BillerCreateInvoicePayload` declares those fields as `number`; the previous change measured this and
recorded widening those payload types in the generator as a deferred follow-up, calling it a
prerequisite for *this* change. It is not, provided this change obeys one constraint: **every value
the draft returns is already rounded to two decimals** (four for a rate). At that scale the round trip
through a double is lossless, so the truncation the follow-up warns about cannot happen. Returning
more precision than the column holds is what would make it a defect — so the calculator never does.
Widening the payload types stays in the generator, in Framework mode, out of this change's scope
(**HR-MODES-001**, **HR-CODEGEN-001**).

**Date arithmetic follows `billerDerivePeriodBounds`, not `Date`.** Comparing `deliveredAt` to a
period, counting months between two anniversaries and counting days in a window are all string and
table arithmetic. Constructing a `Date` re-opens the timezone defect that function exists to close,
and would also break the seam's "reads no clock" test the moment anyone reached for `new Date()`
without an argument.

### D3 — The nothing-to-bill criterion moves from the input to the result

Today the calculator returns `null` when the four input collections are empty. From now on it returns
`null` when it produced **no line at all** — which is CN-11's own wording: no fee, no refund, no
transits, no services, no charges.

The two criteria agree on every case the old one covered (empty collections produce no line), and the
new one additionally covers the case the old one could not see: a customer whose devices are outside
their anniversary month with nothing else in the period. **BR-BILLER-015 anticipated exactly this in
writing** — its `[ASUNCIÓN]` note says the criterion may be refined and that the invariant it fixes
does not change with it — so this is an `extiende`, with a new sibling rule, and not a contradiction.

**This breaks a fixture, and that is the point.** The pinned contract test's `buildInput()` builds an
annual device with `deliveredAt: '2020-01-01'` for period `202607`, with no transit, service or
charge. Under the refined criterion that customer produces no line, so `main()` returns `null` — while
the test `'returns a draft with the documented shape and field types for a fully populated input'`
asserts the draft is not null. The test's *intent* (assert the shape) survives; its *fixture* does
not. The fixture must be given something billable — a July anniversary, or one transit. This is
recorded as an explicit task rather than left for whoever hits the red test.

### D4 — Each of the six concepts, and what the input can and cannot supply

The order below is the order of `lines`, which the composer persists as `sort`.

| # | Concept | Amount | `deviceCount` | `quantity` | `sourceRef` |
| - | --- | --- | --- | --- | --- |
| 1a | `Cuota de Servicio (anual MM/AAAA – MM/AAAA)` | sum of `tariff.feeAmount` over the annual devices whose anniversary month is the period | those devices | same count | `null` |
| 1b | `Cuota de Servicio` | sum of `tariff.feeAmount` over the pay-per-use devices with a highway transit | those devices | same count | `null` |
| 2 | `Devolución cuota (prorrateo dd/mm/aaaa – dd/mm/aaaa)` | negative, CN-4 | devices refunded | same count | `null` |
| 3 | `Peajes Autopistas` | sum of `netAmount` over `businessLine: 'HIGHWAY'` transits | distinct `deviceId` among them | number of transits | `null` |
| 4 | `Parkings / Zona regulada` | sum of the `ORA` services' net amounts | `0` | number of services | `null` |
| 5 | `Otros servicios` | sum of the `EESS` and `REST` services' net amounts | `0` | number of services | `null` |
| 6 | `Cargos adicionales – <concepto>` | the charge's `amount` | `0` | `1` | the charge's id |

Four points that are decisions, not transcription:

1. **The annual and pay-per-use fees are two lines, not one.** §4b.4 gives the annual fee a covered
   window in its concept text and the pay-per-use fee none, so they cannot share a line. They are
   *at most* two lines: every annual device charged in one period necessarily shares the same
   anniversary month, hence the same twelve-month window, so a single annual line always suffices.
2. **Ties are broken so the output is byte-stable.** Charges are ordered by `chargedAt`, then by id.
   Nothing else in the six is order-sensitive, because every other concept is an aggregate.
3. **A service line reports `deviceCount: 0`.** Verified, not chosen: `BillerBillingServiceSnapshot`
   carries `id`, `serviceType`, `occurredAt`, `amount` and `discountAmount` — and no device link at
   all. The `service` aggregate stores `deviceCode` as free text (it may be empty, or name a device
   that does not exist), and the worker does not project it into the snapshot. §4b.2 allows a dash in
   that column, which is what a zero renders as. Widening the input to carry `deviceCode` would let a
   later change count devices here; it is not worth a contract change for a dash.
4. **A charge line reports `deviceCount: 0` too**, per §4b.4's dash, even when the charge names a
   device — a charge is not attributed to a set of devices.

### D5 — VAT: the tax per line is always per line; only the invoice's tax total obeys `vatRounding`

`BillerInvoiceLineDraft` requires a `taxRate` and a `grossAmount` per line, so every line gets both
regardless of the parameter: `taxRate` is `parameters.vatRate` at scale 4, and `grossAmount` is the
line's net plus its own tax rounded to two decimals.

What `vatRounding` decides is the **invoice's** `taxTotal`: `TOTAL` (the default) rounds
`netTotal × vatRate` once; `LINE` sums the per-line taxes. `grossTotal` is then `netTotal + taxTotal`
in both cases.

**The consequence is stated rather than hidden:** under `TOTAL`, the sum of the lines' `grossAmount`
may differ from `grossTotal` by up to a cent. The invoice's balancing identity, per §4b.5, is
`total = base + tax` — the printed invoice sums the lines' *net* amounts and shows one VAT figure; it
never sums their gross amounts. Making the two coincide would need the rounded total tax to be
allocated back across the lines by largest remainder, a mechanism with no reader: nothing prints or
sums line gross amounts.

**The toll line carries the invoice's rate, not the operator's.** A transit arrives with its own
`taxRate` and `grossAmount` (BR-BILLER-003 forbids revaluing them, and this change does not), but the
summary shows their **net** sum and one VAT figure over the whole base. That is what the real invoice
does and what the worked example balances to: `19,96 × 0,21 = 4,19`.

### D6 — The refund counts whole months from the anniversary, and the month of cancellation is consumed

Let `A` be the **first day of the anniversary month** on or before `deregisteredAt` — the start of the
annual period the device was charged for — and `D` the deregistration date, which by construction lies
inside `[A, A + 1 year)`.

`A` is aligned to the MONTH, not to the anniversary date, because that is how the fee is charged:
CN-1 compares only the month of `deliveredAt` against the period, and prints its covered window as
whole months. Deriving `A` from the anniversary date put the two rules a year apart whenever the
cancellation fell earlier in the anniversary month than the delivery day — the fee opened a fresh
year while the refund believed the previous one was all but consumed, so a device delivered on the
15th and cancelled on the 10th was charged a full year with nothing returned. Both rules now start
from the same day.

- **`MONTHLY` (default):** `consumed = months(A → D) + 1` (the cancellation month counts as consumed),
  `unconsumed = 12 − consumed`, and `refund = −feeAmount × unconsumed / 12`. The refunded window
  printed in the concept runs from the first day of the month after `D` to the last day of the annual
  period.
- **`DAILY`:** the same window, counted in days — `refund = −feeAmount × days(D+1 → end of the annual
  period) / days(A → end of the annual period)`, so a 366-day year divides by 366.

A device deregistered in the twelfth month of its year yields `unconsumed = 0`, so the concept's
amount is zero and, per the "a zero concept is not emitted" requirement, no line appears at all.

**This deviates from the product definition's illustrative example, deliberately and on the product
owner's decision.** That example says a device charged on 1 January and deregistered on 15 March
refunds "mar→dic" — ten twelfths, refunding the month of the cancellation. The owner settled on whole
months with the cancellation month consumed, which gives nine twelfths (April to December). The
example is the older text; the decision is the newer one. Recorded here so nobody re-derives the
example's arithmetic and reports a defect.

**The leap day is irrelevant to both rules.** A device delivered on 29 February once needed its
anniversary clamped to the 28th in a non-leap year. It does not any more: both rules now reason about
the anniversary MONTH, so 29 February and 1 February open the same annual period. The clamping helper
that existed for it was deleted rather than left dead, because it encoded the day alignment this
decision replaced and the next reader would have taken it for the canonical way to find an
anniversary. A leap year still changes the `DAILY` denominator, which divides by the days the annual
window actually contains.

### D7 — CN-5 implements the default branch only; the mid-period adjustment is deferred with its mechanism named

The product definition lists CN-5's mid-period proration as an open question, still unanswered by the
client, and states that by default a tariff change aligns to the anniversary with no proration.
**BR-BILLER-007** crystallises precisely that: one tariff per device, no assignment history, the change
always aligned to the anniversary. The model therefore satisfies the default for free — the next
anniversary charges the new `feeAmount` — and this change implements nothing extra for CN-5.

**Deferred, with its mechanism:** the configurable mid-period adjustment would need (a) a
tariff-change date on `device`, which is a schema change to an aggregate this change does not touch,
plus a migration; (b) the old tariff's amount, which no row records once `tariffId` is overwritten,
so it needs an assignment-history table or a snapshot column; and (c) a new runtime parameter beside
the existing five, frozen on the run like them (BR-BILLER-012). None of that is arithmetic, and all of
it is contradicted by BR-BILLER-007 as written — so it is not a follow-up to this change but a change
of its own, which would have to derogate BR-BILLER-007 first.

**Consequence for the demonstration, stated plainly:** the dataset's A12 case (a device switched to
pay-per-use on 16 May 2026, against a 28 April anniversary) will show "from now on it is pay-per-use",
with **no adjustment of the year already charged**. That is the default branch behaving correctly, not
a defect.

### D8 — Test strategy and runner

Test-first, without exception, for every rule. The rules are pure functions over plain data, so each
one's test is a **table of fixtures**: input row in, expected line or expected `null` out. No
`TestingModule`, no mock, no database, no fixture file. Write the failing table first, watch it fail,
then write the function.

Runner, from `backend/`:

```
npx jest --testPathPatterns "biller-calculate-invoice"
```

Never the whole suite, and never the bare string `biller` as a pattern: it matches this worktree's own
path and would run everything. Never pipe the run through `tail` without capturing the exit code — a
truncated green tail over a red run has bitten this repository before.

The judge of a test here is the mutation it catches. "Would this test fail if I broke the rule it
covers?" — a test that asserts a line exists without asserting its amount does not qualify. Each table
carries at least one boundary row: the anniversary month and the month either side of it, a
deregistration on the first and on the last day of a period, a refund of zero months, a concept whose
amount cancels to zero, and both values of each of the two parameters.

### D9 — Harness rules, and how the approach honours each

The change touches `backend/src/@app/biller/billing-run/application/calculate/`, its sibling `domain/`
types and possibly `shared/functions/`. Seven active rules match `backend/src/@app/**`; the full
declaration is in `proposal.md`. Two are worth a design-level word:

- **HR-CODEGEN-001** — every file this change touches is hand-written and carries no
  `@aurora-catalyst-generated` header, so the `.origin` reconciliation never applies. The one place
  the generator does constrain the design is the invoice payload types of D2, and the answer there is
  to stay inside the column scale rather than to edit generated output.
- **HR-ACL-001** — the calculator consumes `BillerBillingInput` directly. There is no second shape to
  narrow into and therefore no temptation to write `as unknown as`; the domain types *are* the
  canonical contract.

## Assumptions recorded

These are decisions taken on the evidence available, written down so a later reader can challenge the
premise rather than the arithmetic.

1. **The refund uses the device's *current* tariff `feeAmount`, not the amount actually invoiced a
   year ago.** CN-4's formula says "annual fee already charged", and the calculator input carries no
   invoice history — verified: `BillerBillingInput` has no invoices member and the seam reads no
   repository. The current amount is correct in the only case the model admits: BR-BILLER-007 gives a
   device exactly one tariff with no assignment history, so "the amount charged" and "the amount on
   the tariff today" are the same value unless a tariff's own price was edited between the charge and
   the deregistration.
2. **A one-off service's billable amount is `amount − discountAmount`, with a null discount read as
   zero.** The service aggregate stores `amount` ("stored as delivered", source column
   `importe_servicio`) and a nullable `discountAmount` (`importe_descuento`) and no third net column,
   unlike a transit, which carries `baseAmount`, `discountAmount` **and** `netAmount` with the import
   validating `base − descuento = sin_impuesto`. Reading `amount` as the base and subtracting the
   discount is the reading consistent with that parallel and with the invoice detail table, which
   prints Importe and Descuento as separate columns for both. **To validate with the client** — the
   alternative reading (that `importe_servicio` is already net) would raise the service lines of every
   invoice by the discounts.
3. **The pay-per-use fee is triggered by a `HIGHWAY` transit that is also a `CHARGE`.** The product
   definition's §4.1 qualifies the trigger as `id_linea_negocio = 1` **and** `tipo_evento = 1`, which
   is a charge; the `transit` aggregate's own field description, shipped earlier, says only "at least
   one HIGHWAY transit". The two differ solely for a month containing a highway credit and no highway
   charge — a rebate with no travel. The NARROWER criterion is implemented, because it is what the
   product definition states literally and because a month whose only highway movement is a rebate is
   not a month of use. A `CREDIT` transit is still billed inside `Peajes Autopistas`; it simply does
   not, on its own, make the month chargeable. The field description in `transit.aurora.yaml` is the
   loose one and should be tightened when that aggregate is next touched.
4. **The device's `payPerUseFrom` / `payPerUseTo` window is not read.** Verified: those columns exist
   on the `device` aggregate but the worker does not project them into
   `BillerBillingDeviceSnapshot`. The fee mode plus the highway transit decides M-2; the window is
   documentation of when the modality applies, and using it would need a contract change.
5. **The customer's own `status` and `deregisteredAt` are not read by any rule.** They are in the
   input, and the fee obligation is a property of the *device* (CN-2), not of the customer. Stated so
   nobody adds a customer-level gate and quietly changes what a deregistered customer's last month
   bills.
6. **The period's UTC anchor is inherited unchanged** from the previous change's D15b, including its
   accepted two-hour edge in local time. This change makes no timezone decision.

## Risks / Trade-offs

- **A rounding defect is invisible until an operator adds up an invoice by hand.** → Every monetary
  operation goes through the exact integer helpers of D2, each rule's test table carries a row whose
  arithmetic does not divide evenly, and the balancing identity of §4b.5 is asserted as its own test
  over a composed invoice, not only per rule.
- **The refined nothing-to-bill criterion silently suppresses invoices if a rule is wrong.** A bug
  that makes a fee rule return no line turns into "no invoice", which reads like correct CN-11
  behaviour rather than like a defect. → The fee rules are tested for the positive case first, and
  the run's own counters keep distinguishing *processed* from *invoiced* (BR-BILLER-015), so a month
  where invoices vanish is visible in the panel as a gap between the two numbers.
- **Nothing can be demonstrated end to end.** With `biller_customer` empty, no run reaches a
  calculation. → Accepted deliberately: the rules are pure and fully unit-testable, and loading data
  is a separate change with its own decisions (the import screen of §8). Mixing them would put twelve
  arithmetic rules behind a data fixture.
- **The two assumptions marked "to validate with the client" (the service discount and the credit
  trigger) change amounts if they are wrong.** → Both are isolated in one named function each, and
  each is covered by a test row that states the assumption in its name, so reversing either is a
  one-line change plus one fixture.
- **BR-BILLER-015's `### Implementa` section cites line numbers inside the calculator that this
  change moves.** → Catalog drift, caught by `/business-rules:audit` and repaired when
  `/business-rules:promote` runs after archive; a task covers it.

## Migration Plan

None. No schema change, no migration, no data backfill, no configuration change, and no change to any
public API surface. The five runtime billing parameters already exist and are already frozen on every
run (BR-BILLER-012); this change is the first consumer of `vatRounding` and `prorationBase`, both of
which already have their defaults seeded.

Rollback is reverting the commit: the pipeline returns to producing structurally complete invoices
with empty line sets, exactly as it does today, because nothing outside the calculator changes.

## Open Questions

- **What does the printed invoice show for a service line's device count?** The design emits zero and
  §4b.2 permits a dash; whether the PDF prints a dash, a blank or nothing at all is a layout decision
  belonging to the invoice-rendering change. It does not affect any amount, any requirement or any
  task here.
- **Should a future invoice keep the operator's own tax rate per transit for reporting?** The summary
  deliberately does not (D5), and the detail page prints amounts as delivered. If the business later
  needs tax broken down by rate, that is a reporting question over the persisted transits, not a
  change to the summary.
