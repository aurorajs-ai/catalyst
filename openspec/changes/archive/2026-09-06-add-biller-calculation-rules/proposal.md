## Why

The billing pipeline exists and runs end to end, but it prices nothing: change 3a
(`archive/2026-09-05-add-biller-billing-run-pipeline`) shipped the whole execution model and left the
pricing behind a single pure seam, `BillerCalculateInvoiceService.main(input)`, whose body returns an
empty draft with `'0.00'` totals. Every invoice the demonstration produces is therefore structurally
complete and arithmetically meaningless.

This change fills that body with the calculation rules of the product definition, and nothing else.
It is the last piece that turns "the pipeline works" into "the invoice is right".

## What Changes

The whole change lands inside one existing hand-written service and the pure functions it composes.
There is **no** new endpoint, **no** new aggregate, **no** pipeline change and **no** schema change.

**Implemented here**

- **M-1 · annual fee (CN-1)** — a device with `feeMode: 'ANNUAL'` is charged its tariff's full
  `feeAmount` once a year, in the month of the anniversary of `deliveredAt` (BR-BILLER-001: the
  anniversary is the delivery date, never the contract date). It is never prorated when charged.
- **M-2 · pay-per-use fee** — a device with `feeMode: 'PAY_PER_USE'` is charged its tariff's
  `feeAmount` as a *monthly* fee, and only in a month in which it recorded at least one highway
  transit that is also a charge (`businessLine: 'HIGHWAY'` and `eventType: 'CHARGE'`), which is how
  the product definition states it. One-off services never trigger it, and neither does a highway
  rebate on its own. No such transit that month means no fee that month.
- **CN-2 · registration and deregistration** — `deliveredAt` opens the fee obligation and
  `deregisteredAt` closes it. A device deregistered before the period accrues no fee in it.
- **CN-4 · early-termination refund** — the only proration in the engine. An annual device already
  charged that is deregistered before completing its year produces a **negative** line for the
  unconsumed fraction: `refund = annual fee × (unconsumed months / 12)`. The refund covers **whole
  months only, and the month of cancellation is not refunded**. `parameters.prorationBase` selects
  `MONTHLY` (the default) or `DAILY`.
- **CN-6 · one-off charges** — every pending charge in the period becomes its own line. The engine
  *incorporates* charges; it never computes them.
- **CN-7 · line composition** — the invoice summary is built as six concepts in a fixed order, and a
  concept whose amount is zero is not emitted at all (§4b.2 and §4b.4 of the product definition).
- **CN-10 · transits of a deregistered device** — transits are always billed, whether or not the
  device was registered on the transit date or on the cycle date. They arrive already priced from the
  motorway operator (BR-BILLER-003) and are real consumption. Deregistration affects the *fee* only.
- **VAT and balancing (§4b.5)** — the summary lines sum to the pre-tax base, VAT is
  `parameters.vatRate` applied to that base, and `parameters.vatRounding` selects whether the rounding
  happens once over the total (`TOTAL`, the default) or per line (`LINE`).
- **CN-11 · refined criterion** — the calculator returns `null` when the period produced no line at
  all. Today it returns `null` only when the four input collections are empty; from now on a customer
  who *has* devices, but whose period yields no fee, no refund, no transit amount, no service amount
  and no charge, also produces no invoice.
- **CN-12 · reachable** — a period whose lines sum to a negative total now actually happens, so
  `toRefund: true` stops being unreachable code.

**Already delivered by change 3a — nothing is needed here, and nothing was forgotten**

| Rule | Why no work is needed |
| --- | --- |
| CN-8 · manual trigger and physical deletion of a month | Delivered whole by 3a's control plane |
| CN-9 · simulated failure switch | Delivered whole by 3a |
| CN-11 · a customer with no activity produces no invoice | The *mechanism* is delivered — the calculator returns `null` and the worker writes nothing. This change only refines the *criterion* |
| CN-12 · a negative total is flagged and excluded from the remittance | The *mechanism* is delivered — `toRefund` on the draft, honoured by the composer and the remittance. This change only makes it **reachable** |

**CN-3 · promotions — absorbed, nothing to build**

The product owner settled that a promotion *is* a tariff: "las promociones son tarifas con un nombre,
si quiero tener una promoción de 5 € pues creo la tarifa 5 €/año… tarifa y promoción es lo mismo".
That is crystallised as **BR-BILLER-006** (*la tarifa ES la promoción*), and the `promotion` aggregate
was deleted in change `simplify-biller-tariff-model`. A tariff's `feeAmount` already carries the
discounted price, so there is no discount to apply, no overlap to resolve and no scope to distinguish
between. This change models **no discounts**.

**CN-5 · tariff change — the default branch only, by explicit decision**

The product definition lists CN-5's exact mid-period proration as its own open question, still
unanswered by the client, and states that **by default the change aligns to the anniversary with no
proration**. **BR-BILLER-007** already crystallises exactly that: one tariff per device, and a tariff
change always aligned to the anniversary. The model therefore satisfies CN-5's default for free —
changing a device's tariff means the next anniversary charges the new amount, which is what this
change implements. The configurable mid-period adjustment is **not** built: it would need a
tariff-change date the model does not store and a new runtime parameter. It is recorded as a deferred
follow-up in `design.md`, with its mechanism and its cost.

## Capabilities

### New Capabilities

- `biller-calculation-rules`: what an invoice contains and why — the two fee modes and when each is
  due, the early-termination refund, the six summary concepts in their fixed order, the VAT
  calculation and the mandatory balancing, the refined nothing-to-bill criterion, and the negative
  total becoming reachable.

### Modified Capabilities

- `biller-billing-run`: exactly one requirement changes — *"The pipeline runs before the calculation
  rules exist"*. It was transitional by construction: its scenario "a run completes with
  arithmetically empty invoices" stops being true the moment the calculator computes real amounts. It
  is therefore **removed**, and its surviving invariant — the calculator is the pipeline's single
  pricing seam, so implementing it changes no pipeline behaviour — is **added** as the requirement
  *"The calculator is the pipeline's only pricing seam"*, carrying the surviving scenario over
  verbatim. Nothing else in that capability's fifteen other requirements changes.

## Business rules affected

The conflict-detection procedure was run against `blueprint/business-rules-index.json` and the eighteen
`BR-BILLER-*` rules of `blueprint/biller/business-rules/`. Seven rules are touched; one of them is
extended, and there is no contradiction.

| Rule | Action | Justification |
| --- | --- | --- |
| BR-BILLER-001 | `mantiene` | CN-1 reads the annual anniversary from the device's `deliveredAt`, exactly as the rule fixes it |
| BR-BILLER-003 | `mantiene` | CN-10 aggregates transit amounts as delivered and never revalues, rounds or re-signs them |
| BR-BILLER-006 | `mantiene` | It is *why* CN-3 needs no work: the tariff is the promotion, and its `feeAmount` already carries the discount |
| BR-BILLER-007 | `mantiene`, and it **constrains** this change | One tariff per device with no assignment history is what makes CN-5's default branch the only implementable one |
| BR-BILLER-012 | `mantiene` | The calculator consumes the five parameters frozen on the run and never reads configuration itself |
| BR-BILLER-016 | `mantiene` | This change makes a negative total reachable for the first time; the rule's behaviour is unchanged |
| BR-BILLER-015 | `extiende` | See below |

**BR-BILLER-015 is the one tension, and the rule's own text already resolves it.** Its statement says
a customer "sin dispositivos, sin tránsitos, sin servicios y sin cargos pendientes" produces no
invoice — a criterion about the *input*, which is what 3a could implement. The product definition's
CN-11 states the real criterion: no fee to charge, no refund, no transits, no services and no one-off
charges — a criterion about the *result*. After this change a customer who has a device that carries
no fee this month, and nothing else, also produces no invoice. The rule anticipated this in writing:
its `[ASUNCIÓN]` note says the criterion "puede afinarse… El invariante que esta regla fija — sin
factura, sin número, sin remesa, pero procesado — **no cambia con ello**". There is therefore **no
contradiction**: the invariant holds unchanged and only the criterion widens. Recorded as `extiende`,
with a new sibling rule carrying the refined criterion.

### Nuevas

- BR-BILLER en `biller/device` — La cuota anual se cobra íntegra en el mes del aniversario del dispositivo y solo en ese mes, sin prorrateo al cobrar
- BR-BILLER en `biller/device` — La cuota de pago por uso se devenga como cuota mensual solo en el mes con al menos un tránsito de autopista del dispositivo
- BR-BILLER en `biller/device` — La devolución por baja anticipada prorratea por meses enteros y no devuelve el mes de la baja
- BR-BILLER en `biller/transit` — Los tránsitos del periodo se facturan siempre, con independencia de si el dispositivo estaba de alta en la fecha del tránsito o del ciclo
- BR-BILLER en `biller/invoice` — El resumen de la factura son seis conceptos en orden fijo, y un concepto cuyo importe es cero no se emite
- BR-BILLER en `biller/invoice` — El IVA se calcula sobre la base de la factura, su redondeo lo decide `vatRounding` y el cuadre es total = base + IVA
- BR-BILLER en `biller/invoice` — Un cliente cuyo periodo no produce ninguna línea no genera factura (criterio refinado de CN-11, extiende BR-BILLER-015)

## Harness rules applicable

The change touches `backend/src/@app/biller/billing-run/application/calculate/`, its sibling
`domain/` types and possibly `shared/functions/`. Seven active rules match `backend/src/@app/**` in
`blueprint/harness-rules-index.json`. None is violated.

| Rule | Severity | Declaration | Justification |
| --- | --- | --- | --- |
| HR-BARRELS-002 | blocking | **COMPLY** | The rule governs `@bridges` module barrels versus their `adapters/` sub-barrel; this change creates no `@bridges` module and no adapter at all |
| HR-BARRELS-003 | informational | **COMPLY** | The new pure functions are reached through the existing `calculate/index.ts` and `shared/functions/index.ts` barrels; no import names an implementation file of another module |
| HR-MODES-001 | informational | **COMPLY** | Solution mode: each rule is written for the field and the case it prices, with no defensive generic loop "in case another concept appears" |
| HR-CODEGEN-001 | blocking | **COMPLY** | Every file touched is hand-written and carries no `@aurora-catalyst-generated` header; no parallel module is created to avoid editing a generated one |
| HR-PERSISTENCE-001 | blocking | **COMPLY** | The calculator persists nothing and computes no update delta, so `Obj.diffAtomic` never applies here |
| HR-FLOWS-001 | blocking | **COMPLY** | No hand-written protocol flow is added: this is arithmetic inside an existing application service, with no controller, resolver or GraphQL fragment |
| HR-ACL-001 | blocking | **COMPLY** | No `as unknown as` cast: the calculator consumes the domain types of `@app/biller/billing-run/domain` directly, which are already the canonical shape of its input |

## Impact

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts` —
  the body of `main()`, today a placeholder, becomes the composition of the rules in the fixed order
  of the six summary concepts.
- `backend/src/@app/biller/billing-run/application/calculate/` — new sibling files, one named pure
  function per rule, plus their `.spec.ts` table-driven fixtures; the folder barrel keeps exporting
  only the service.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts`
  — the pinned contract test survives, but one of its fixtures must change: the current
  `buildInput()` (an annual device delivered in January, period `202607`) produces no line under the
  refined CN-11 criterion and would return `null` where that test asserts a non-null draft.
- `backend/src/@app/biller/billing-run/shared/functions/` — possibly extended with the exact
  multiplication and division helpers the annual fraction and the VAT need, beside the existing
  `billerAddAmounts`.
- **No change** to any `blueprint/biller/*.aurora.yaml`, any Drizzle schema, any migration, any queue,
  any worker, any endpoint or any frontend file.
- **No demonstrable end-to-end effect yet.** The seeder plants bounded contexts, permissions,
  key-values and the default tariffs only; `biller_customer` is empty, so no run has a customer to
  price. The rules are fully unit-testable regardless, because they are pure.
