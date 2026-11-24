## Why

The billing engine works end to end but has no operator screen: its three control-plane operations
(`billerLaunchBillingRunBillingRun`, `billerRetryBillingRunCustomerBillingRun`,
`billerCancelBillingRunBillingRun`) are reachable only over GraphQL, so the CN-8 demonstration —
pick a month, press Facturar, watch it advance, retry the customer that failed, delete the month and
repeat — cannot be performed from the panel at all.

Every operation, permission and read this screen needs already shipped and is on `main`. What is
missing is the screen.

## What Changes

- The **runs list** (`/biller/billing-run`) gains a control plane above the table: a period control
  (`AAAAMM`), a cycle selector, a **Facturar** button and a **Borrar facturación del mes** action.
  Launching refetches the list so the new run appears in it, and the list keeps refetching while any
  visible run is still in flight.
- The **run screen** (`/biller/billing-run/edit/:id`, the generated detail component) gains, above
  its form card, a **stepper over the six stages** with each stage's counters, and the run's
  **unresolved errors** with a per-customer **Reintentar** action.
- Progress is **polled**, not pushed, exactly as the engine's archived design D14 prescribes: the
  run, its stage rows and its error rows are read through the generated read operations. The poll
  dies with the component, pauses while the tab is hidden, and stops on a terminal state.
- The deletion of a month is confirmed in a dialog that names the period and states plainly that the
  month's invoices, lines and remittance are physically removed.
- A failed customer whose simulated-failure switch is on is labelled **as simulated** in the error
  list, carrying BR-BILLER-005's demonstration-utility labelling into the screen that shows the
  failure it produces.
- New Spanish/English translation keys under the existing `biller` scope
  (`biller.billing-run.*`). No new i18n scope, no new loading strategy.
- **Backend scope: none.** No new operation, permission, resolver, handler, schema or migration.
- **Not in scope:** the demonstration dataset. It still does not exist, so this screen can be
  exercised against an empty customer set and a zero-customer run, but a full demonstration waits on
  the data change.

## Capabilities

### New Capabilities

- `biller-billing-control-panel`: what an operator can do to a billing run from the panel — launch a
  period, watch its stages advance, retry a failed customer, delete a month — and what the screen
  must show while each of those is happening.

**Why a new capability rather than requirements added to an existing one.** `biller-billing-run`
specifies the engine: its state machine, its stages, its counters, its idempotency, its physical
reversal. Those requirements describe what the backend does and are true with no client at all.
`biller-crm-panel` specifies the master-data face of the panel — customers, devices, tariffs,
charges. Neither covers operator behaviour over a run, and folding it into `biller-billing-run`
would put screen requirements inside the engine's contract, where a reader looking for the engine's
guarantees would have to step over them.

### Modified Capabilities

None. The engine's requirements are unchanged — this change consumes them.

## Business rules affected

- `BR-BILLER-005` — **extiende**. The rule obliges the panel to label `isBillingFailureSimulated`
  visibly as a demonstration utility. Its exhaustive cases cover the customer form only. This change
  extends the same obligation to the run's error list, where the failure that switch produced is
  shown, via a new sibling rule (below). The existing rule is untouched.
- `BR-BILLER-008` — **mantiene**. The engine deliberately dead-letters the customer whose simulated
  switch is on; the panel renders that outcome and never reproduces the decision.
- `BR-BILLER-009` — **mantiene**. One vigent run per period. The panel resolves the period's run
  through the period registry row, which exists precisely because of this rule, and surfaces the
  refusal when a launch collides.
- `BR-BILLER-010` — **mantiene**. An already-billed period is not reprocessed. The panel surfaces
  the backend's refusal and adds no second gate of its own.
- `BR-BILLER-011` — **mantiene**. A failing customer does not invalidate the month, and a retry
  reuses the run id. The retry button calls the operation that implements this; it does not decide
  anything about the run.
- `BR-BILLER-012` — **mantiene**. Parameters are frozen onto the run at launch. The panel does not
  read or present them in this change.
- `BR-BILLER-013` — **mantiene**. Stage counters are incremented atomically outside the customer
  transaction. They are exactly what the stepper reads.
- `BR-BILLER-018` — **mantiene**. Deleting a month returns the consumed charges to pending. The
  confirmation dialog tells the operator the deletion is physical; the reversal itself is the
  backend's.

### Nuevas

- BR-BILLER en `biller/billing-run` — El panel etiqueta como simulado el fallo de un cliente cuyo
  interruptor `isBillingFailureSimulated` está activo, para que un fallo de demostración nunca se
  lea como una incidencia real de facturación
- BR-BILLER en `biller/billing-run` — Borrar la facturación de un mes exige una confirmación
  explícita que nombre el periodo y advierta de que el borrado es físico e irreversible

## Harness rules applicable

Paths this change touches: `frontend/src/app/domains/admin/apps/biller/billing-run/**`,
`frontend/public/i18n/biller/*.json` and `docs/`. No path under `backend/` or `blueprint/` is touched.
One path under `packages/` is: `packages/cli/src/templates/monorepo/docs/`, written by the packager
because `docs/` is a mirrored path — never by hand. Nothing under `packages/cli/src/generator/` or
the generation contract is touched.

- `HR-CODEGEN-001` (blocking, `frontend/src/app/**`) — **COMPLY**. The two generated components
  (`billing-run-list.component.ts`, `billing-run-detail.component.ts`) are edited **in place**
  inside `#region customizations` markers, following the established
  `purchase-invoice-header-detail.component.ts` precedent. No parallel or shadow module is created
  to avoid touching a generated file; `.origin` reconciles the edits on the next regeneration.
- `HR-BARRELS-003` (informational, `frontend/src/app/domains/admin/apps/**`) — **COMPLY**. The new
  files live inside the `billing-run` module and are imported by relative path from within that same
  module, exactly as the generated components already import `../data-access/*`. Nothing outside the
  module imports them, so no deep-path crosses a module boundary. They are deliberately NOT added to
  the generated `features/index.ts` / `data-access/index.ts` barrels: those barrels are regenerated
  output, and widening them is both an `.origin` conflict for no consumer and the shape that has
  previously closed an import cycle in this repository.
- `HR-BARRELS-002` (blocking, matches the `frontend/src/app/domains/admin/apps/**` glob) —
  **COMPLY**, vacuously: the rule governs the `@bridges` module barrel and its adapter sub-barrel,
  and this change introduces no `@bridges` asset.
- `HR-MODES-001` (informational, `frontend/src/app/**`) — **COMPLY**. This is Solution mode. The
  stepper, the progress bar and the error list are composed from primitives that already exist
  (`HlmProgressImports`, `HlmSelectImports`, `HlmAlertDialogImports`, `hlmInput`, `au-status-badge`)
  and stay local to the `billing-run` module. No shared component is promoted into
  `@aurora/components` and no change is proposed to `packages/cli/`.

`HR-BARRELS-001` matches by path but is `derogated`, so it does not govern. No other active rule's
`byPath` pattern matches any file this change touches.

## Impact

**Frontend, `biller` bounded context only.**

Generated files edited in place (`@aurora-catalyst-generated`, reconciled by `.origin`):

- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-list.component.ts`
- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-detail.component.ts`

New hand-written files inside the same module:

- `features/billing-run-launch-panel.component.ts` — period + cycle + Facturar + delete
- `features/billing-run-stepper.component.ts` — the six stages and their counters
- `features/billing-run-errors.component.ts` — unresolved errors and per-customer retry
- `data-access/billing-run.derive.ts` — the pure projection functions (current step, per-stage
  status, distinct cycles, period formatting) and their spec
- `data-access/billing-run-control.service.ts` — the Apollo calls for the three scalar mutations and
  the panel's reads
- `data-access/use-billing-run-polling.ts` — the polling composable and its spec

Translations extended (merged, not replaced, by the generator's add-if-missing writer):

- `frontend/public/i18n/biller/es.json`, `frontend/public/i18n/biller/en.json`

Reused, unchanged: the GraphQL documents in `billing-run.graphql.ts`,
`billing-run-stage.graphql.ts`, `billing-run-error.graphql.ts` and `billing-period.graphql.ts`; the
Apollo error link and `GRAPHQL_ERROR_HANDLER`; `CurrentAccountService.hasPermission`; the `biller`
Transloco scope.

Permissions consumed (already seeded in `backend/src/@app/biller/biller.seed.ts`):
`biller.billingRun.launch`, `biller.billingRun.retryCustomer`, `biller.billingRun.cancel`,
`biller.billingRun.get`, `biller.billingRunStage.get`, `biller.billingRunError.get`,
`biller.billingPeriod.get`, `biller.customer.get`.

Not affected: the backend, the Aurora YAML schemas, the database, the navigation tree, the route
table, `packages/cli/` and the generation contract.
