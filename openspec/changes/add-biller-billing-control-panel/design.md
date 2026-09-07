## Context

See `proposal.md` — Why. What follows is only the state of the code this design has to fit into,
verified against `main` in this worktree rather than assumed.

**The three control-plane mutations take scalars, not the generic payload/constraint shape.** In
`frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.graphql.ts`, under a
comment that says so explicitly:

| Document | Arguments | Returns |
| --- | --- | --- |
| `launchBillingRunBillingRunMutation` | `period: String!`, `cycle: String!` | the run |
| `retryBillingRunCustomerBillingRunMutation` | `runId: ID!`, `customerId: ID!` | `Boolean` |
| `cancelBillingRunBillingRunMutation` | `runId: ID!` | `Boolean` |

**Everything the panel reads already has a generated document.**
`billerFindBillingRunById` (run), `billerGetBillingRunStages` (`where.billingRunId`),
`billerGetBillingRunErrors` (`where.billingRunId`, `where.isResolved`) and
`billerGetBillingPeriods` (`where.period`). The billing-run-error fragment already carries
`customer { … isBillingFailureSimulated }` and `attempts`, `stage`, `error`, `isResolved` — no
document needs changing.

**The routes.** `frontend/src/app/domains/admin/apps/biller/biller.routes.ts` declares exactly three
routes for this module: `billing-run` (list), `billing-run/new` and `billing-run/edit/:id`. Both of
the latter load the same generated `billing-run-detail.component.ts`, differing only by
`data.mode`.

**The error pipeline exists and ends in a toast.** `apollo.factory.ts` builds an `errorLink` that
calls `extractGraphqlErrorTranslations` (`graphql.ts:92`) and hands the result to
`GRAPHQL_ERROR_HANDLER`, whose Aurora implementation
(`handlers/aurora-graphql-error.handler.ts`) calls `toast.error(...)`. Screens already rely on it:
the generated list's delete `catch` block is empty but for the comment
`// error displayed by GRAPHQL_ERROR_HANDLER`.

**Polling has a precedent in this repository.**
`frontend/src/app/domains/admin/apps/queue-manager/queue/data-access/use-queue-polling.ts` — a
3-second `interval` closed over `takeUntilDestroyed(destroyRef)`, paused while `document.hidden`,
re-fetching on `visibilitychange`, with the listener removed in `destroyRef.onDestroy`. The engine's
archived design (`2026-09-05-add-biller-billing-run-pipeline`, D14) names that file as the intended
precedent for this panel.

**Composing hand-written code into a generated component has a precedent too.**
`purchase-invoice-header-detail.component.ts` (`@aurora-catalyst-generated`) imports
`resolveSupplierDocumentView` from a sibling `*.view.ts` inside `// #region customizations` markers
and renders the projection inside `<!-- #region customizations -->` in its template.

## Goals / Non-Goals

**Goals:**

- Put the control plane where the operator already is, with no new route and no navigation edit.
- Read progress from the persisted stage counters and nothing else.
- Make the poll's lifetime provably shorter than the screen's.
- Keep every hand-written decision in pure functions that a unit test can drive without a DOM.

**Non-Goals:**

- No backend change of any kind. If a requirement here appears to need one, it is a defect in this
  design, not a licence to widen the scope.
- No new shared component in `@aurora/components`, no new capability in `packages/cli/`, no new
  i18n scope, no new transport.
- No request batching. It is mutually exclusive with the upload link and per-operation auth in this
  project and must not be introduced.
- Real-time push (WebSocket). Rejected once already in the engine's D14; nothing here reopens it.

## Decisions

### D1 — The stepper lives on `billing-run/edit/:id`, because `/biller/billing-run/:id` does not exist

The placement decision handed to this change says the stepper belongs on the run **detail** screen
and cites `/biller/billing-run/:id`, and it rejects a dedicated route because that would need edits
to the generated routes **and** navigation files.

That URL does not exist. `biller.routes.ts` declares `billing-run`, `billing-run/new` and
`billing-run/edit/:id`, and the CLI emits exactly that shape for every module. Adding
`billing-run/:id` would be a routes edit — the very thing the decision rejects — so the decision's
own rationale selects the screen that already exists: **`billing-run/edit/:id`**, rendered by the
generated `billing-run-detail.component.ts`, reachable from the list's existing edit action.

The panel section is composed **above** the form card, inside the component's
`#region customizations` markers. The generated form below it is left exactly as the generator emits
it; this design neither hides it nor rewrites it. Editing a generated file in place is what
**HR-CODEGEN-001** prescribes (case 1 of its matrix), and building a parallel screen to avoid the
edit is what its case 2 forbids.

**Alternatives considered.** (a) A new read-only route `billing-run/:id` — rejected: it is a routes
edit, and the routes file is bounded-context-scope output that a regeneration rewrites. (b) An
expandable row or dialog on the list — rejected: a six-stage stepper with counters and an error list
does not fit a row, and it would put the run's whole story in a transient surface.

### D2 — Every decision the panel makes lives in a pure `*.view.ts`; the components only render it

Following the `purchase-invoice-header-supplier-document.view.ts` precedent, one module-local file
`data-access/billing-run.derive.ts` holds the projections, as plain exported functions over plain
data:

- `resolveStageSteps(stageRows)` → the six stages in fixed order, each classified `finished` /
  `current` / `pending` with its four counters. **The current stage is the first with a start
  timestamp and no end timestamp**, per the `biller-billing-run` requirement "Stage counters are the
  panel's data source"; a stage with no row is `pending` with zero counters.
- `resolveDistinctCycles(customers)` → the sorted, de-duplicated non-empty `billingCycle` values.
- `toPeriod(monthValue)` → `YYYY-MM` to the `AAAAMM` the engine takes, range-checking the month.
- `isPollingActive(runState)` → `true` for `CREATED`, `VALIDATING`, `IN_PROGRESS`.

Three thin components consume them and do nothing else of consequence:
`billing-run-launch-panel.component.ts`, `billing-run-stepper.component.ts`,
`billing-run-errors.component.ts`. They are inputs-and-outputs only: the generated components own
the calls and the navigation, matching how the relationship components in this repository are shaped
(pure `input()`/`output()`, events out, no fetching inside).

**Why.** The frontend runner is `@angular/build:unit-test` over Vitest with `isolate: false`; module
mocking there is flaky (`vi.mock` of a module is documented as such in the runner notes of
`2026-09-01-redesign-session-expiry-recovery`). Pure functions need no mocking at all, which is why
the load-bearing logic goes there and the components stay dumb.

### D3 — The three mutations and the panel's reads go through one module-local Apollo service

No fetcher in `frontend/src/@aurora/modules/graphql/fetchers/index.ts` fits: they are all shaped for
the generic `payload` / `query` / `constraint` contract, and these three mutations take scalars. This
is exactly the escape hatch the `catalyst-data-layer` skill reserves for "neither a fetcher nor a
composable fits".

`data-access/billing-run-control.service.ts`, an `@Service()` following
`queue-manager/queue/data-access/queue.service.ts` verbatim in shape: `inject(Apollo)` plus
`inject(Injector)`, every call wrapped in `runInInjectionContext`, `fetchPolicy: 'network-only'` on
reads, one method per operation, the documents imported from the module's own generated
`*.graphql.ts` files. Reads that the generated documents already cover (`billerFindBillingRunById`,
`billerGetBillingRunStages`, `billerGetBillingRunErrors`, `billerGetBillingPeriods`,
`billerGetCustomers`) go through the same service so the polling composable has one dependency.

**Alternatives considered.** Adding a scalar-argument fetcher to `@aurora/modules/graphql` — that is
Framework mode, it widens a shared surface for one caller, and `HR-PORTS-001` governs
`frontend/src/@aurora/**`. Out of scope; if a second module ever needs the same shape, that is the
moment to promote it.

### D4 — Polling: one composable, three stop conditions, a bounded failure budget

`data-access/use-billing-run-polling.ts`, modelled on `use-queue-polling.ts`:

- `interval(3_000).pipe(takeUntilDestroyed(destroyRef))` — the subscription is torn down with the
  component, so **the poll cannot outlive the screen**. This is the mechanism, not a convention.
- A tick is skipped while `document.hidden`; a `visibilitychange` listener re-fetches immediately on
  return and is removed in `destroyRef.onDestroy`.
- Each tick issues **three separate requests** (run, stages, errors). Not batched — see Non-Goals.
- **Stop conditions.** The tick is a no-op once the run's state is `COMPLETED`, `FAILED` or
  `CANCELLED`: those cannot advance (`biller-billing-run`, "A terminal state does not move again",
  plus the completion states, which only a deletion moves — and a deletion navigates away).
  `COMPLETED_WITH_ERRORS` is **not** in that set — the engine moves it to `COMPLETED` when its last
  error resolves — but it advances only when an operator retries, so the poll goes idle there and
  the retry action re-arms it. Polling a run that has sat with errors for a week would be three
  requests every three seconds forever, for a screen nobody is going to see move.
- **A failed tick does not tear the poll down.** As in the precedent, the last good snapshot stays
  on screen and only the absence of any data raises the error state.
- **A persistently failing poll stops after three consecutive failures** and offers a manual
  "reintentar". This is not defensive decoration: `skipGlobalErrors` in the error link filters by
  RFC 6749 error code (`getOAuthErrorCode`), so it **cannot** suppress a generic read failure — an
  unbounded poll against a downed API would emit a toast every three seconds indefinitely. Three is
  the smallest budget that rides out a single blip without becoming a toast storm.

**Alternative considered.** Re-running the whole route resolver on a timer — rejected: resolvers are
one-shot fetchers by design (`catalyst-data-layer`, pattern 3), and re-running one would fight the
router rather than refresh a view.

### D5 — Between pressing Facturar and the first counter, the screen is explicit, never empty

The launch returns the run in `CREATED`, and no stage row exists yet.

- **On the list**, the launch is awaited, a success toast fires, and `paginated.refetch()` runs, so
  the new row appears in state `CREATED`. While the visible page holds a run in a non-terminal
  state, the list re-runs the same `refetch()` on the shared 3-second tick — one request per tick,
  the existing paginate call, no new document — so the operator watches the state badge and the
  counters move in the table they are already looking at.
- **On the run screen**, the stepper is built from the fixed list of six stages, not from the rows
  returned. A stage with no row renders `pending` with zero counters. While the run is `CREATED` or
  `VALIDATING`, the header of the stepper says the run is starting. There is never an empty area and
  never a "no data" message.

### D6 — A refused launch is presented by the pipeline that already exists, and this change adds nothing to it

The launch handler
(`backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts`)
throws `ConflictException` for both refusals — a run already in progress for the period, and a
period already billed. Nest builds the body `{ statusCode: 409, message, error }`, the Apollo driver
publishes it under `extensions.originalError`, `hasOriginalError` accepts it, and
`GRAPHQL_ERROR_HANDLER` toasts it. The screen therefore does exactly what the generated list already
does for a delete: `await` the call, and in `catch` do nothing but leave the comment. The launch
control is re-enabled in `finally`, and the period and cycle are left as the operator set them.

**A verified correction to record here.** These two refusals ship a **plain English string**, not a
`translation` key: `A billing run is already in progress for period "…"` and
`Period "…" is already billed; delete it before relaunching.`
`extractGraphqlErrorTranslations` translates `originalError.translation` when present and otherwise
passes `originalError.message` through — so today the toast is correct, visible and in English. That
is a **backend** gap, and it is already the subject of the active change
`openspec/changes/systematize-translated-errors`, which inventories exactly this class across the
whole backend. It is deliberately **not** fixed here: this change has zero backend scope, and
patching two exceptions in passing would fragment that change's work. The spec requirement is
therefore written about the *path* (one message, through the shared pipeline, no second error path)
and not about the language of the text.

### D7 — The delete action resolves a period to a run through the period registry, not by guessing

The operator says "delete the billing of this month"; the mutation takes a run id.

`billerGetBillingPeriods` with `where: { period: { eq: '<AAAAMM>' } }` returns the registry row,
which carries `currentBillingRunId`. That row is the same one the launch handler checks, it is
unique per period (BR-BILLER-009), and the deletion removes it (engine design D8) — so a period
resolves to **zero or one** run, never to an ambiguous set, even though earlier `CANCELLED` attempts
remain in the run history. No heuristic, no "most recent", no sort.

- No row → the operator is told there is nothing to delete for that period; nothing is sent.
- A row → the confirmation dialog opens naming the period.

**The confirmation is required**, using the `hlm-alert-dialog` already imported by the generated
list. The deletion is physical and irreversible (engine design D8: invoice lines, invoices and the
remittance are deleted, not soft-deleted), and the product definition calls it a demonstration
utility — which is precisely why the safeguard belongs on the screen and not in the operator's
memory. This is the second new rule declared in the proposal.

### D8 — The cycle is chosen from the values present in the customer master

`cycle` is `varchar(8)`, a free code, not an enum: no option list exists to generate from. The
control is an `HlmSelect` filled from `resolveDistinctCycles(customers)` over one
`billerGetCustomers` read issued when the panel mounts. One distinct value → preselected. Zero →
the control is empty, the launch is disabled and the screen says why.

**Alternatives considered.** (a) Hardcoding `C01`, the value every row of the delivered dataset
carries — rejected: it is a data value, not a contract, and it would silently bill the wrong
population the day a second cycle exists. (b) A DSL `aggregation` block with
`groupBy: ['billingCycle']` — rejected on a concrete mechanical ground: the generated
`billerGetCustomers` document's selection set asks for the full customer fragment, and an aggregate
row cannot populate its non-nullable fields, so the aggregate would have to travel on a
hand-written document — more surface than the reduction it saves. (c) A backend distinct-cycles
endpoint — rejected: backend scope is zero.

**The trade-off, stated.** Reading customers to fill a dropdown is more data than the dropdown
needs. It is acceptable here because the demonstration dataset is small and because the alternative
that is actually cheap (b) costs a hand-written document; if the customer master ever grows, the
honest fix is (c), in a change that owns backend scope.

### D9 — The period control is a native month input, not a calendar

`hlmInput` on `<input type="month">`, converted `YYYY-MM` ⇄ `AAAAMM` by the two pure functions in
D2. A run bills a month; `au-date-picker` selects a day, so using it would mean silently discarding
the day the operator picked — a control that lies about what it captures. The native control is
keyboard-accessible and localized by the browser, and `hlmInput` gives it the panel's appearance.

### D10 — New keys go into the existing `biller` bundles, and a regeneration will not eat them

Keys are added under `billing-run` in `frontend/public/i18n/biller/es.json` and `en.json`, in
English, with Spanish values — the scope the biller screens already declare with
`provideTranslocoScope('biller')`. No new scope, no change to the eager/lazy split.

This is safe against `catalyst generate`, and the reason is mechanical rather than hopeful:
`CodeWriter.generateFrontTranslations` (`packages/cli/.../code-writer.ts:1241`) **reads the existing
JSON, and writes each key only when it is `undefined`**. It is an add-if-missing merge, not a
rewrite, so hand-added keys survive. (Recorded here because the opposite assumption — "generated
file, therefore my keys are temporary" — would push this design towards a second scope for no
reason.)

### D11 — Both screens get the dashboard page header

The pattern is a hard project rule, and it is verifiable in
`frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.ts`: a wrapper
`div.mb-2.flex.items-center.justify-between.gap-4`, inside it a `div` holding an `h1` with the
`ng-icon` and the title, and beneath the `h1` a `p.text-muted-foreground.mt-1.text-sm` with the
subtitle; actions sit in the right-hand `div`.

Both generated components currently render the `h1` with its icon and **no subtitle**. The edit adds
the subtitle paragraph and the wrapping `div`, in place, inside `#region customizations`.

### D12 — Permission gating is an affordance, and the backend stays the boundary

`inject(CurrentAccountService).hasPermission(...)` gates each control, against the permissions
already seeded in `backend/src/@app/biller/biller.seed.ts`:

| Control | Permission |
| --- | --- |
| Facturar | `biller.billingRun.launch` |
| Borrar facturación del mes | `biller.billingRun.cancel` |
| Reintentar cliente | `biller.billingRun.retryCustomer` |

Gating hides a control that would fail; it authorizes nothing. `@Auth` on the resolvers is the
boundary and remains untouched. This is why the change does not touch the security surface as the
project defines it: no guard, no permission definition, no endpoint, no secret, no token handling —
only a read of permissions the session already carries.

### D13 — Test strategy and runner

**Runner:** `pnpm --dir frontend exec ng test --include="<glob>"`. Do **not** use
`pnpm --filter aurora-front test -- <pattern>` — it fails schema validation (recorded in the runners
section of `2026-09-01-redesign-session-expiry-recovery`, which is the most recent measurement).
Full suite for the final check: `pnpm --filter aurora-front test`. Types are checked with
`pnpm --filter aurora-front build`; `tsc --noEmit` compiles zero files on this frontend and is a
false green.

**TDD is active** for every hand-written unit here, red → green → refactor.

- `data-access/billing-run.derive.spec.ts` — the whole of D2's projection surface. These are the
  tests that would fail if the logic broke: a stepper built from rows out of order, a run with
  three rows and three missing, two stages open at once, a `202607` ⇄ `2026-07` round trip, a
  customer list with blank and duplicate cycles.
- `data-access/use-billing-run-polling.spec.ts` — the lifecycle: a tick fires while in flight; no
  tick after the state turns `COMPLETED`; no tick while `document.hidden`; an immediate fetch on
  `visibilitychange`; the poll surviving one failure and stopping after three; and no request after
  the injector is destroyed. Drive time with Vitest fake timers, `document.hidden` with a spy.
- Component specs stay thin, and only for wiring that a projection test cannot reach (a click emits
  the output; a missing permission renders no control).
- **No test for the generated components' own generated content** — that is `.eta` territory and
  belongs to Framework mode.
- Because the runner uses `isolate: false`, use `vi.spyOn(instance)` plus `mockRestore()` in
  `afterEach` rather than `vi.mock()` of a module.

### D14 — Nothing is promoted to `@aurora/components`

There is no stepper primitive in `frontend/src/@aurora/components/`. The stepper is composed from
what exists — `HlmProgressImports` (already used by `queue-list.component.ts`),
`HlmSelectImports`, `HlmAlertDialogImports`, `hlmInput`, `au-status-badge`, `ng-icon` — and stays
inside the `billing-run` module. Promoting a shared stepper would be a new shared UI category, which
is Framework mode and an architectural decision this change is not authorized to take
(**HR-MODES-001**: Solution mode consumes the existing surface).

## Risks / Trade-offs

- **The stepper sits on an edit form.** `billing-run/edit/:id` renders the generated create/edit
  form, and a live progress view above a form is an unusual pairing. → Accepted: the alternative is
  a routes edit, which the placement decision rejects. The run's write-heavy fields are `readonly`
  in the schema (`customersTotal`, `customersOk`, `customersFailed`, `invoicesCreated`,
  `parameters`), so the form cannot be used to contradict what the stepper shows.
- **Three requests every three seconds, per open run screen, plus one for the list.** → Bounded by
  the stop conditions in D4 and by the hidden-tab pause; the reads are already indexed
  (`billingRunId` and `state` carry indexes in the YAML). Not batched, by project rule.
- **A `COMPLETED_WITH_ERRORS` run polled only after a retry.** If the engine were ever to resolve an
  error without an operator retry, the screen would show a stale state until the operator refreshed.
  → Accepted: `biller-billing-run` says a retry is the only path out of that state, so the
  assumption is the spec's, not this design's.
- **Reading the customer master to fill the cycle dropdown.** → Stated in D8 with its cheaper
  alternatives and why each was rejected; revisit if the master grows.
- **The refusal toast is in English.** → Out of scope by construction (D6) and already owned by
  `systematize-translated-errors`. The operator still sees a correct, specific message.
- **`.origin` conflicts on the next `catalyst generate --force`.** Four generated files are edited.
  → This is the reconciliation HR-CODEGEN-001 exists for, and the new files are deliberately kept
  out of the generated barrels so no generated file grows a hand-written export. Two of the four —
  the list and the detail component — confine their edits to `#region customizations` blocks, so the
  three-way merge has a clean seam. The other two do NOT, and cannot: manual verification forced the
  REMOVAL of a cross-bounded-context relation from `billing-run.columns.ts` and from the shared
  fragment in `billing-run.graphql.ts`, and a removal has no region to live in. A regeneration
  restores both, and the symptom is silent and total — the runs table renders "no runs found" over
  every row. `billing-run.cross-context.spec.ts` is the guard: three assertions that fail loudly the
  moment either file asks for a foreign relation again.
- **The demonstration dataset does not exist.** The screen can only be exercised against an empty
  customer set and a zero-customer run. → The spec makes that state a requirement rather than a gap,
  so the screen is correct on the day the data lands.

## Deferred follow-ups

Found by the SPEC-CONFORMITY pass (task 9.3) and deliberately NOT built here, each with its
mechanism and its entry point.

- **Nothing guards that the module's translation keys exist in both bundles.** → Every component
  spec loads `TranslocoTestingModule` with `langs: { en: {}, es: {} }`, so a deleted or misspelled
  key renders as a raw key and no test notices. All 65 `biller.*` keys the panel uses were audited
  mechanically during 9.3 and resolve in BOTH `public/i18n/biller/es.json` and `en.json`, so
  scenario 11.3 holds today — nothing protects it tomorrow. Not built here because a test that reads
  the i18n bundles and diffs them against a module's key list is a new CATEGORY of test for this
  repository, and this project does not create an architectural artifact on AI initiative. Entry
  point: a data spec beside `billing-run.cross-context.spec.ts`, which would generalize to every
  module and therefore deserves the conversation first.
- **The customer master is read WHOLE, with its PII, to derive a list of cycle codes.**
  `getCustomerCycles()` issues the module's generated `getQuery` with no `variables` at all — no
  limit and no narrowing — and the fragment it spreads selects `iban`, `taxId`, `email`, `address`
  and `postalCode`. Every customer's bank details therefore reach the browser on every visit to the
  runs list, and the payload grows with the master, all to read one field per row. D8 justified the
  ROW count and never addressed the field set. → Not built here because the cheap half (a limit) and
  the right half (a narrow document of its own) differ, and the second contradicts this service's
  own rule that it adds no GraphQL of its own — a product and design call rather than a defect fix.
  Entry point: `billing-run-control.service.ts`'s `getCustomerCycles`.
- **The three mutations' GraphQL variables are untested.** `billing-run-control.service.spec.ts`
  asserts the two read statements; `launch(period, cycle)`, `retryCustomer(runId, customerId)` and
  `cancel(runId)` have no assertion on the `variables` they build, and two of them take positionally
  interchangeable ids. Swapping `{ runId: customerId, customerId: runId }` in `retryCustomer` would
  retry the wrong entity in production and leave every test in this change green, because the list
  and detail specs assert the arguments passed to a DOUBLED service, one layer above the mapping.
  → Not built here: three assertions in an existing spec, deliberately left as the next cheap win
  rather than folded into a review-fix round.
- **A run deleted from under an open run screen keeps its stale snapshot on screen.**
  `use-billing-run-polling.ts` replaces its snapshot only on a successful read, so a run that goes
  away leaves the last one visible. In practice the read does not resolve to `null` at all — the
  generated find-by-id handler throws `NotFoundException` — so the tick FAILS, and after the budget
  the screen says the progress is unreadable rather than saying the run is gone. → No spec scenario
  covers it: deletion happens from the list, which navigates nowhere near this poll. The shape is a
  consequence of D4's "a failed read must not blank the screen". Recorded so it is a known choice
  rather than an oversight; the real remedy is to tell "read failed" from "run is gone", which needs
  a decision about what the screen should then say.
- **The list and the run screen disagree about a retried run.** `isPollingActive` excludes
  `COMPLETED_WITH_ERRORS`, so the list stops re-reading a run whose retry is in flight, while the
  run screen — which reads the stage counters instead of the state — keeps following it. An operator
  who retries from the run screen and walks back to the list sees a badge that does not move until
  something else re-reads the table. → Not changed here: making the list follow that state would put
  every run at rest in it back under a three-second poll, which is the failure mode the run screen's
  own rule exists to prevent. The remedy is for the list to ask the same finer question, which means
  reading stage counters it does not fetch today.

## Migration Plan

None. No schema change, no migration, no data backfill, no configuration. The change is additive
frontend code plus translation keys; rolling it back is reverting the commit, and nothing persisted
depends on it.

## Open Questions

None that would change the specs, the approach or the task breakdown.
