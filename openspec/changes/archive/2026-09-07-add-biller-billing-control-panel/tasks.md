## 0. Runners and standing rules

Read this section before starting any task below. These are the runners and traps `design.md`
Decision 13 records, measured on this repository — not assumed from the backend's conventions.

- **Frontend tests:** `pnpm --dir frontend exec ng test --include="<glob>"`. Do **NOT** use
  `pnpm --filter aurora-front test -- <pattern>` — it fails schema validation.
- **Full frontend suite:** `pnpm --filter aurora-front test`.
- **Frontend types:** `pnpm --filter aurora-front build`. Do **NOT** trust `tsc --noEmit` — it
  compiles zero files on this frontend and is a false green.
- Run every suite in the FOREGROUND with an explicit timeout and capture the exit code. Never pipe
  through `| tail` alone — it masks the exit code.
- The runner is `@angular/build:unit-test` over Vitest with `isolate: false`, so `vi.mock()` of a
  module is FLAKY. Use `vi.spyOn(instance)` plus `mockRestore()` in `afterEach`.
- **TDD IS ACTIVE** for every hand-written unit in this change (Complex tier, no opt-out). Follow
  `superpowers:test-driven-development`: write the FAILING test first, SEE it fail, then implement.
  Below, every `RED` task must be observed failing before its `GREEN` sibling is written.
- **TDD exemption:** the two `@aurora-catalyst-generated` components. Their generated content is
  tested at the `.eta` template level in Framework mode, never over the regenerable output. Test the
  hand-written units they compose, not the components themselves.
- **Backend scope is ZERO.** If a task appears to need a backend, schema, migration or
  `packages/cli/` edit, STOP and escalate — do not widen the change.
- **The demonstration dataset does not exist.** Every manual check below is performed against an
  empty customer master and a zero-customer run. A full demonstration waits on the data change; that
  is a stated condition of this change, not a blocker for it.

## 1. Ground the implementation in what is already there

- [x] 1.1 Read `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.graphql.ts`
      and confirm the three control-plane documents take the scalar arguments `design.md` Context
      records (`period`/`cycle`, `runId`/`customerId`, `runId`) — verify by quoting the three `gql`
      signatures in the task note.
      **Confirmed** (`billing-run.graphql.ts:208-234`), verbatim:
      `mutation BillerLaunchBillingRunBillingRun($period: String!, $cycle: String!)` →
      `billerLaunchBillingRunBillingRun(period: $period, cycle: $cycle) { ...BillerBillingRunFields }`;
      `mutation BillerRetryBillingRunCustomerBillingRun($runId: ID!, $customerId: ID!)` →
      `billerRetryBillingRunCustomerBillingRun(runId: $runId, customerId: $customerId)`;
      `mutation BillerCancelBillingRunBillingRun($runId: ID!)` →
      `billerCancelBillingRunBillingRun(runId: $runId)`. The file's own comment above them states the
      three deliberately do NOT follow the generic `payload`/`constraint` shape.
- [x] 1.2 Read `frontend/src/app/domains/admin/apps/queue-manager/queue/data-access/use-queue-polling.ts`
      and `.../queue/data-access/queue.service.ts` — the two shapes D3 and D4 copy. Verify by naming
      the four lifecycle mechanisms the polling file uses (`interval`, `takeUntilDestroyed`,
      `document.hidden` skip, `visibilitychange` listener removed in `destroyRef.onDestroy`).
      **Confirmed.** The four mechanisms, in the file: `interval(POLLING_INTERVAL_MS)`;
      `.pipe(takeUntilDestroyed(destroyRef))`; the tick body `if (!document.hidden) doFetch();`; and
      `document.addEventListener('visibilitychange', onVisibility)` paired with
      `destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', onVisibility))`.
      A fifth detail copied: the error signal is only raised when there is NO previously-loaded data
      (`if (queues().length === 0) queuesError.set(true)`). `queue.service.ts` is an `@Service()` with
      `inject(Injector)` + `inject(Apollo)`, every call inside `runInInjectionContext`,
      `fetchPolicy: 'network-only'` on reads and `catchError((err) => throwError(() => err))` — a
      re-throw, never a swallow.
- [x] 1.3 Read `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts`
      and its sibling `*-supplier-document.view.ts` — the composition precedent D1/D2 follow. Verify
      by locating both `#region customizations` markers (the import block and the template block).
      **Confirmed** — the generated component carries THREE marker pairs, not two: the import block
      (`:19-21`, `// #region customizations` … `// #endregion`), the template block (`:101-156`,
      `<!-- #region customizations -->` … `<!-- #endregion -->`) and a class-member block (`:175-177`,
      holding `readonly supplierDocumentView = computed(() => resolveSupplierDocumentView(...))`).
      The sibling `*-supplier-document.view.ts` is a pure module: no Angular decorator, no `inject`,
      one exported function over already-loaded data, with its own `.view.spec.ts` beside it.
- [x] 1.4 Read `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.ts` and
      copy out the exact page-header markup (D11). Verify by quoting the wrapper `div`, the `h1`
      with its `ng-icon`, and the `p.text-muted-foreground.mt-1.text-sm` subtitle.
      **Copied** (`dashboard.component.ts:90-100`):
      `<div class="mb-2 flex items-center justify-between gap-4">` → `<div>` →
      `<h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">` with
      `<ng-icon name="lucideLayoutDashboard" class="text-[1em]" />` and the title, then
      `<p class="text-muted-foreground mt-1 text-sm">{{ t('dashboard.page.Subtitle') }}</p>`; actions
      sit in a right-hand `div`. Both billing-run components today have
      `<div class="mb-2 flex items-center justify-between">` with a bare `h1` and no subtitle and no
      inner wrapper `div` — the edit adds the `gap-4`, the wrapper and the subtitle paragraph.
- [x] 1.5 Confirm the eight permissions D12 consumes exist in
      `backend/src/@app/biller/biller.seed.ts` (`biller.billingRun.launch`, `.retryCustomer`,
      `.cancel`, `.get`; `biller.billingRunStage.get`; `biller.billingRunError.get`;
      `biller.billingPeriod.get`; `biller.customer.get`). Verify with a grep that returns all eight.
      **All eight present.** `grep -nE "name: 'biller\.(billingRun\.(launch|retryCustomer|cancel|get)|billingRunStage\.get|billingRunError\.get|billingPeriod\.get|customer\.get)'" backend/src/@app/biller/biller.seed.ts`
      → `:35 biller.customer.get`, `:269 biller.billingRun.get`, `:301 biller.billingRun.launch`,
      `:307 biller.billingRun.retryCustomer`, `:313 biller.billingRun.cancel`,
      `:328 biller.billingRunStage.get`, `:367 biller.billingRunError.get`,
      `:406 biller.billingPeriod.get`. Backend untouched — read-only verification.

## 2. The pure projection layer (RED → GREEN)

- [x] 2.1 **RED** — write `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-panel.view.spec.ts`
      covering every projection D2 declares, and see it fail. Cases that must be present because
      they would pass with broken logic otherwise: stage rows arriving out of order still produce
      the six stages in engine order; a run with three rows renders three `pending` stages with zero
      counters (not "missing"); the current stage is the FIRST row with `startedAt` set and
      `finishedAt` null; two open rows still yield exactly one `current`; no open row yields no
      `current`; `resolveDistinctCycles` de-duplicates, drops null/blank and sorts; `toPeriod('2026-07')`
      is `'202607'` and `toMonthValue('202607')` is `'2026-07'` (round trip both ways);
      `isPollingActive` is true only for `CREATED`, `VALIDATING`, `IN_PROGRESS`.
      Verify: `pnpm --dir frontend exec ng test --include="**/billing-run-panel.view.spec.ts"`
      fails on every case.
      **RED observed** — `pnpm --dir frontend exec ng test --include="**/billing-run-panel.view.spec.ts"`
      exited 1 with `TS2307: Cannot find module './billing-run-panel.view'`, so every one of the 19
      cases failed. One deviation to record: task 2.1 asks that "two open rows still yield exactly
      one `current`" without saying what the second becomes; design D2 declares exactly three
      classifications (`finished`/`current`/`pending`), so the second open row is `pending` and the
      step still carries `hasRow: true` and its real counters. No fourth status was invented.
- [x] 2.2 **GREEN** — write `features/billing-run-panel.view.ts` with the exported pure functions of
      D2 (`resolveStageSteps`, `resolveDistinctCycles`, `toPeriod`, `toMonthValue`,
      `isPollingActive`) plus the `StageStep` type. No Angular imports, no `inject`, no fetching.
      Verify: the same scoped command exits 0.
      **GREEN** — `features/billing-run-panel.view.ts` exports `BILLING_RUN_STAGE_ORDER`,
      `resolveStageSteps`, `resolveDistinctCycles`, `toPeriod`, `toMonthValue`, `isPollingActive`
      and the `StageStep` / `StageStatus` types. No Angular import, no `inject`, no fetching — the
      only import is the generated `aurora.types`. Same scoped command: **exit 0, 19/19 passed.**
- [x] 2.3 Confirm the stage classification matches the engine's own definition by citing the
      `biller-billing-run` requirement "Stage counters are the panel's data source" in a JSDoc on
      `resolveStageSteps`, and optionally `@rule BR-BILLER-013`. Verify: the citation resolves to a
      real requirement in `openspec/specs/biller-billing-run/spec.md`.
      **Cited.** `resolveStageSteps` carries a JSDoc naming the `biller-billing-run` requirement
      "Stage counters are the panel's data source" and the two sentences it takes from it (the
      counters are authoritative; the current step is the first stage with a start and no end), plus
      `@rule BR-BILLER-013`. The citation resolves: `openspec/specs/biller-billing-run/spec.md:111`
      carries that requirement, and `blueprint/biller/business-rules/billing-run-stage.md:55` carries
      BR-BILLER-013.

## 3. The data-access service

- [x] 3.1 Write `data-access/billing-run-control.service.ts` as an `@Service()` shaped exactly like
      `queue.service.ts` (D3): `inject(Apollo)` + `inject(Injector)`, every call inside
      `runInInjectionContext`, `fetchPolicy: 'network-only'` on reads. Methods: `launch(period, cycle)`,
      `retryCustomer(runId, customerId)`, `cancel(runId)`, `findRun(id)`, `getStages(runId)`,
      `getUnresolvedErrors(runId)`, `findPeriodRegistry(period)`, `getCustomerCycles()`. Every
      document imported from the module's own generated `*.graphql.ts` files — write no new GraphQL
      document. Verify: `pnpm --filter aurora-front build` exits 0 and a grep shows zero new `gql`
      template literals in the module.
      **Written.** `data-access/billing-run-control.service.ts` — `@Service()`, `inject(Injector)` +
      `inject(Apollo)`, every call inside `runInInjectionContext`, `fetchPolicy: 'network-only'` on
      all five reads, one method per operation: `launch`, `retryCustomer`, `cancel`, `findRun`,
      `getStages`, `getUnresolvedErrors`, `findPeriodRegistry`, `getCustomerCycles`. Every document
      is imported from a generated `*.graphql.ts` (`billing-run`, `billing-run-stage`,
      `billing-run-error`, `billing-period`, `customer`). Verify: `pnpm --filter aurora-front build`
      **exit 0**, and `grep -rn "gql\`" ` over the five hand-written files returns **0** — no new
      GraphQL document anywhere in the module.
- [x] 3.2 Confirm no method swallows an error: each returns the Observable so the caller's `catch`
      leaves presentation to `GRAPHQL_ERROR_HANDLER` (D6). Verify by grepping the file for
      `catchError` and confirming any use only re-throws, as `queue.service.ts` does.
      **Confirmed.** Every one of the eight methods ends its pipe with
      `catchError((err) => throwError(() => err))` — a re-throw, the same shape `queue.service.ts`
      uses. Nothing is caught and turned into a default; presentation stays with
      `GRAPHQL_ERROR_HANDLER`. `grep -c catchError` over the file returns 8, one per method.

## 4. The polling composable (RED → GREEN)

- [x] 4.1 **RED** — write `data-access/use-billing-run-polling.spec.ts` against the lifecycle
      requirements of the delta spec, and see it fail. Required cases, each one of which fails if
      the corresponding mechanism is dropped: a tick fires while the run is `IN_PROGRESS`; NO tick
      fires once the run reads `COMPLETED`, `FAILED` or `CANCELLED`; NO tick fires while
      `document.hidden` is true; a fetch fires immediately on `visibilitychange` when the tab
      returns; one failed tick leaves the previously-loaded snapshot on screen and the poll alive;
      three consecutive failures stop the poll and raise the error state; the manual restart re-arms
      it; and NO request is issued after the injection context is destroyed. Drive time with Vitest
      fake timers and `document.hidden` with `vi.spyOn`, per §0.
      Verify: `pnpm --dir frontend exec ng test --include="**/use-billing-run-polling.spec.ts"`
      fails on every case.
      **RED observed** — the scoped run exited 1 with
      `TS2307: Cannot find module './use-billing-run-polling'`; all 17 cases failed. The stub is a
      plain object provided through DI with `vi.fn()` members and `vi.spyOn(document, 'hidden', 'get')`
      restored in `afterEach` — no `vi.mock()` of a module anywhere, per §0.
- [x] 4.2 **GREEN** — write `data-access/use-billing-run-polling.ts` per D4: 3-second `interval`
      closed over `takeUntilDestroyed(destroyRef)`, `document.hidden` skip, `visibilitychange`
      listener removed in `destroyRef.onDestroy`, three separate requests per tick (run, stages,
      errors — never batched), the stop set `{COMPLETED, FAILED, CANCELLED}` plus the idle
      `COMPLETED_WITH_ERRORS` with a `restart()` the retry action calls, and the three-failure
      budget. Verify: the same scoped command exits 0.
      **GREEN** — `data-access/use-billing-run-polling.ts`: `interval(3_000)` closed over
      `takeUntilDestroyed(destroyRef)`, the tick skipped while `document.hidden`, a
      `visibilitychange` listener removed in `destroyRef.onDestroy`, three separate requests per
      tick (run, stages, errors — never batched), the hard stop set
      `{COMPLETED, FAILED, CANCELLED}` plus the idle `COMPLETED_WITH_ERRORS` re-armed by `restart()`,
      and a three-failure budget (`BILLING_RUN_POLLING_FAILURE_BUDGET`) that raises `failed()` and
      stops. Same scoped command: **exit 0, 17/17 passed.**
      **Non-tautology check.** With two mutations applied (`!document.hidden` dropped from the tick
      guard, and `armed = false` flipped to `armed = true` on a terminal state) the same suite went
      to **exit 1, 5 failed / 12 passed**; the file was restored from a backup afterwards and the
      suite re-verified green. The tests observe behaviour, they do not assert a mock.
- [x] 4.3 Verify the "does not outlive the screen" guarantee is structural and not a convention:
      confirm by reading the file that the only subscription is the `takeUntilDestroyed` one and
      that the DOM listener is removed in `destroyRef.onDestroy`. Confirmed by the destroyed-injector
      case of 4.1.
      **Confirmed structurally.** The file holds exactly one `.subscribe` on a long-lived stream —
      `interval(...).pipe(takeUntilDestroyed(destroyRef)).subscribe(...)`; the three per-tick
      `service.*.subscribe(...)` calls are one-shot Apollo observables that complete. The only DOM
      listener is added once and removed in `destroyRef.onDestroy`. The destroyed-injector case of
      4.1 ("issues no request once the injection context is destroyed") passes, and it also
      dispatches a `visibilitychange` AFTER `fixture.destroy()` to prove the listener is gone, not
      merely inert.

## 5. The three presentation components (RED → GREEN)

- [x] 5.1 **RED** — write the thin component specs for the wiring a projection test cannot reach:
      the launch panel emits its `launch` output with the exact `{period, cycle}` the controls hold
      and keeps the button disabled while a launch is in flight and while the period is empty; the
      stepper renders six rows for a three-row input; the error list emits `retry` with the right
      customer id and offers NO retry control for a resolved error; and each control is absent when
      its permission is missing. See them fail.
      Verify: the scoped `ng test --include` run over the three new spec globs fails.
      **RED observed** — the scoped run over the three new spec globs exited 1 with
      `TS2307` for all three component modules; 30 cases failed. Note: the Angular unit-test builder
      type-checks the WHOLE project regardless of `--include`, so the three RED files had to be
      written together before any of them could be seen failing individually.
- [x] 5.2 **GREEN** — write `features/billing-run-launch-panel.component.ts`: `hlmInput` on
      `<input type="month">` (D9), `HlmSelectImports` for the cycle filled from
      `resolveDistinctCycles` (D8) with a single value preselected and an explicit empty state,
      the Facturar button, and the delete action. Pure `input()` / `output()` — no fetching, no
      navigation inside. Verify: 5.1's launch-panel cases pass.
      **GREEN** — `features/billing-run-launch-panel.component.ts`: `hlmInput` on
      `<input type="month">` (D9), `HlmSelectImports` filled from the `cycles` input with a
      `linkedSignal` that preselects a single value and selects nothing when there are several, an
      explicit `NoCycleToBill` message when the master is empty, the Facturar button and the
      "Borrar facturación del mes" action. Pure `input()`/`output()` — it fetches nothing and
      navigates nowhere, which is exactly why a refused launch leaves the controls as the operator
      set them. 13 launch-panel cases pass.
- [x] 5.3 **GREEN** — write `features/billing-run-stepper.component.ts` over `StageStep[]`, using
      `HlmProgressImports` (precedent: `queue-list.component.ts`) and `au-status-badge`. It renders
      the six stages always, a `pending` stage with zero counters, and a "starting" header while the
      run is `CREATED` or `VALIDATING` (D5). Verify: 5.1's stepper cases pass.
      **GREEN** — `features/billing-run-stepper.component.ts` over `StageStep[]`, using
      `HlmProgressImports` (precedent `queue-list.component.ts`) and `au-status-badge` with a
      module-local `BILLING_RUN_STATE_COLORS` map. Six rows always; a `pending` stage renders four
      zeros; a `stepper-starting` line shows while the run is `CREATED` or `VALIDATING` and
      disappears at `IN_PROGRESS`. The progress bar is rendered only for `jobsTotal > 0`, so the
      component performs no arithmetic that could contradict the counters. 9 stepper cases pass.
- [x] 5.4 **GREEN** — write `features/billing-run-errors.component.ts`: per unresolved error the
      customer, stage, attempts and error text, a `Reintentar` action, an explicit empty state, and
      a visible simulated-failure label when `customer.isBillingFailureSimulated` is true — the new
      rule extending BR-BILLER-005. Verify: 5.1's error-list cases pass.
      **GREEN** — `features/billing-run-errors.component.ts`: per unresolved error the customer
      (code + name), the stage, the attempts and the error text, a `Reintentar` action, an explicit
      `errors-empty` state, and a visible `error-simulated` label when
      `customer.isBillingFailureSimulated` is true. The retry control is withheld three ways: no
      permission, `isResolved`, or no `customerId` to retry. 8 error-list cases pass.
      Combined scoped run over the three globs: **exit 0, 30/30 passed.**
- [x] 5.5 Confirm no new component is placed under `frontend/src/@aurora/` (D14, HR-MODES-001).
      Verify: `git status --short frontend/src/@aurora` is empty.
      **Confirmed.** `git status --short frontend/src/@aurora` is **empty**. All five hand-written
      files live inside `apps/biller/billing-run/`.

## 6. Compose into the two generated components

- [x] 6.1 Edit `features/billing-run-list.component.ts` **in place** (HR-CODEGEN-001): add the
      dashboard subtitle to its header per D11/1.4; mount `au-billing-run-launch-panel` above the
      toolbar; wire launch (`await`, success toast, `paginated.refetch()`, empty `catch` with the
      `// error displayed by GRAPHQL_ERROR_HANDLER` comment, re-enable in `finally`); wire the
      period→registry→run resolution and the confirmation dialog for the delete (D7), reusing the
      `hlm-alert-dialog` already imported; and re-run `paginated.refetch()` on the shared tick while
      the visible page holds a non-terminal run (D5). Every addition inside `#region customizations`
      markers. Verify: `pnpm --filter aurora-front build` exits 0 and the file still carries its
      `@aurora-catalyst-generated` header unchanged.
      **Edited in place.** `billing-run-list.component.ts` keeps its `@aurora-catalyst-generated`
      header byte-for-byte and gains five `#region customizations` blocks: the import block, the
      component `imports` entry, the header (wrapper `div` + `gap-4` + the `ListSubtitle`
      paragraph, D11/1.4), the mounted `au-billing-run-launch-panel` above the toolbar, and a
      SECOND `hlm-alert-dialog` (`#deleteMonthDialog`) for the month deletion — placed after the
      generated one so the generated `viewChild(HlmAlertDialog)` still resolves to its own dialog,
      and reusing the `HlmAlertDialogImports` the file already imports. `onLaunch` awaits, toasts,
      `paginated.refetch()`s, catches empty with the
      `// error displayed by GRAPHQL_ERROR_HANDLER` comment and re-enables in `finally`.
      `onRequestDeleteMonth` resolves period → registry → `currentBillingRunId` BEFORE asking
      anything: no registry row means an informative toast and no request sent (D7). The shared
      3-second tick re-runs `paginated.refetch()` only while `hasRunInFlight()` and the tab is
      visible. Verify: `pnpm --filter aurora-front build` **exit 0**, generated header unchanged.
- [x] 6.2 Edit `features/billing-run-detail.component.ts` **in place**: add the dashboard subtitle;
      mount `au-billing-run-stepper` and `au-billing-run-errors` ABOVE the existing form card,
      inside `#region customizations`; wire `useBillingRunPolling` for the route's run id; wire the
      retry action (`await`, toast, restart the poll, refetch). Leave the generated form untouched.
      Verify: `pnpm --filter aurora-front build` exits 0.
      **Edited in place.** `billing-run-detail.component.ts` keeps its generated header and gains
      the same five kinds of block: imports, `imports` array, the header subtitle
      (`DetailSubtitle`), the panel section ABOVE the form card, and the class members. The stepper
      and the error list mount only in `edit` mode; `useBillingRunPolling(() => this.runId())` reads
      the run id from `route.snapshot.params['id']` and issues nothing in `new` mode. The retry
      awaits, toasts and calls `polling.restart()` in `finally` — which both re-arms an idle
      `COMPLETED_WITH_ERRORS` poll and re-reads immediately. A poll that gave up renders
      `ProgressUnreadable` with a restart button. The generated form below is untouched.
      Verify: `pnpm --filter aurora-front build` **exit 0**.
- [x] 6.3 Do NOT add the new files to `features/index.ts` or `data-access/index.ts` (D1/HR-BARRELS-003
      rationale: those barrels are regenerated output and widening them buys an `.origin` conflict
      for no consumer). Import them by relative path from within the module. Verify: `git diff` shows
      no change to either `index.ts`.
      **Confirmed.** `git diff --stat` over `features/index.ts` and `data-access/index.ts` is
      **empty** — neither barrel changed. Every new file is imported by relative path from inside
      the module (`../data-access/…`, `./…`).
- [x] 6.4 Confirm no route and no navigation file is touched. Verify: `git status --short` lists
      neither `biller.routes.ts` nor `biller.navigation.ts` nor `biller-icons.providers.ts`.
      **Confirmed.** `git status --short` lists no `biller.routes.ts`, no `biller.navigation.ts`
      and no `biller-icons.providers.ts`. The whole working tree is the two edited generated
      components, the two i18n bundles and the ten new module-local files.

## 7. Translations

- [x] 7.1 Add the panel's keys under `billing-run` in `frontend/public/i18n/biller/es.json` and
      `frontend/public/i18n/biller/en.json` — English keys, Spanish values in `es.json` (D10). Cover
      at minimum: the two page subtitles, `Period`/`Cycle` control labels, the launch button, the
      delete action, the delete confirmation title and body (naming the period and stating the
      deletion is physical and irreversible), the six stage names, the stage statuses, the
      "starting" wording, the retry action, the simulated-failure label, the "no cycle to bill"
      message, the empty-error-list message and the poll-failure message with its restart action.
      Verify: both files parse as JSON and every key the templates use resolves.
      **Added** — 22 new keys under `billing-run` in both bundles, English keys with Spanish values
      in `es.json` (D10). They cover the two page subtitles (`ListSubtitle`, `DetailSubtitle`), the
      launch button (`Launch`) and its toast, the delete action (`DeleteMonth`), the confirmation
      title and body (`DeleteMonthTitle` / `DeleteMonthConfirmation`, both naming `{{period}}`, the
      body stating the deletion is physical and irreversible and the month billable again), the
      stage statuses (`StageStatus.finished|current|pending`), the "starting" wording (`Starting`),
      the retry action (`Retry`) and its toast, the simulated-failure label (`SimulatedFailure`),
      the "no cycle to bill" message (`NoCycleToBill`), the empty-error-list message
      (`NoUnresolvedErrors`), the poll-failure message and its restart action (`ProgressUnreadable`
      / `RestartPolling`), and `NothingToDelete` for a period that was never billed. The six stage
      names were **already present** and are reused rather than duplicated:
      `biller.billing-run-stage.Stage.{SYNC,CYCLE,CUSTOMER,INVOICE,PDF,REMITTANCE}`.
      Verify: both files parse as JSON (rewritten through `json.load`/`json.dump`), and a script
      that extracts every `t('biller.…')` literal from the five components — expanding the three
      concatenated prefixes into their real enum sets and adding the seven
      `biller.billing-run.State.*` keys `au-status-badge` resolves — reports
      **50 keys checked against both bundles, 0 missing**. `git diff --stat` on the two bundles:
      `24 +++, 1 -` each, additions only.
- [x] 7.2 Confirm no raw key reaches the screen: run the app in Spanish, open both screens and read
      every literal the control plane adds. Verify: no `biller.*` string is visible, per the delta
      spec's "No raw key reaches the screen" scenario.
      Before the browser: a script extracting every `t('biller.…')` literal from the five components
      (expanding the three concatenated prefixes into their enum sets, plus the seven
      `biller.billing-run.State.*` keys `au-status-badge` resolves) found **50 keys, 0 missing** in
      `es.json` and `en.json`; the later spec-conformity pass re-audited the module's full set of 65
      and found the same. That proves no key is ABSENT; it does not prove the rendered screen shows
      none, which is what this task asks.
      **PASSES on the running app.** Both screens swept in Spanish with a DOM scan for any text node
      whose whole content starts with `biller.` or `navigation.`: **zero** on the list and zero on
      the run screen. Every literal reads as Spanish prose — "Procesos de facturación", "Periodo",
      "Ciclo", "Facturar", "Borrar facturación del mes", "Avance del proceso", the six stage names,
      the four counter captions, "Finalizada", "Completado", "Errores sin resolver",
      "Fallo simulado (demo)", "Reintentar" — as do the four toasts and the deletion dialog quoted
      in group 8.
      One key needed its own check because no earlier pass could have seen it: `CyclesUnavailable`
      was added in the review's second round and only renders when the cycles read is REFUSED. Its
      state was forced on the live component, and it rendered "No se han podido leer los ciclos de
      facturación. Recarga la pantalla; si persiste, comprueba que tu cuenta puede leer clientes."
- [x] 7.3 Do NOT create a new Transloco scope and do NOT touch `app.config.ts`. Verify:
      `git status --short frontend/src/app/app.config.ts frontend/public/i18n` shows only the two
      biller bundles changed.
      **Confirmed.** `git status --short frontend/src/app/app.config.ts frontend/public/i18n` lists
      exactly two entries: ` M frontend/public/i18n/biller/en.json` and
      ` M frontend/public/i18n/biller/es.json`. `app.config.ts` is untouched and no new scope was
      declared — every new component uses the existing `provideTranslocoScope('biller')`.

## 8. Manual verification against the state the app is actually in

- [x] 8.1 With an empty customer master: open `/biller/billing-run` and confirm the cycle control is
      empty, the Facturar button is disabled, and the screen says there is no cycle to bill —
      not a bare empty control. **PASSES.** Measured in two halves, because the dev master holds one
      customer and deleting it is not mine to do. Master → empty cycle list: covered by
      `billing-run-panel.view.spec.ts` "returns an empty list for an empty, null or all-blank
      customer master". Empty cycle list → screen: measured live on the running panel by setting the
      component's `cycles` signal to `[]` and reading the rendered DOM back. The panel says
      "No hay ningún ciclo que facturar: ningún cliente del maestro tiene ciclo de facturación
      asignado", and BOTH buttons report `disabled: true`.
- [x] 8.2 Seed one customer with a `billingCycle`, reload, and confirm the cycle is preselected;
      launch a period and confirm the new run appears in the table in state `CREATED` without a
      manual refresh. **PASSES**, with one honest deviation. `C01` arrives preselected. Launching
      `202610` added row 6 with no manual refresh and the toast "Facturación lanzada correctamente."
      The row reads `COMPLETED`, not `CREATED`: against a master with one customer and no device,
      service, transit or charge, the six stages drain in under a second, so the first paint the
      operator can see is already terminal. That is speed, not a defect — the `CREATED` state is
      pinned by `resolveStageSteps`'s own tests.
      **Two defects found here and fixed (commit `5ab63b3f9`).** The table first rendered
      "No se encontraron procesos de facturación" over five rows that were in the database: the
      Account column asked the pagination for `launchedByAccount`, which crosses into `iam/account`,
      and the whole page of rows was lost to "Unknown relation". This CORRECTS the PRD's claim that
      a list degrades quietly with a blank column — that is one of two behaviours, not the rule.
      Second, the stage progress bar painted a two-percent stub for a finished stage, because
      Spartan's indicator offsets by `100 - value` and ignores `max`.
- [x] 8.3 Open that run and confirm all six stages render, un-started ones as pending with zero
      counters, and that the stepper never shows an empty area between launch and the first counter.
      **PASSES.** Run `3580e69e-dbee-4f70-8160-be5270d033ef`: the six rows render in engine order
      (Sincronización, Ciclo, Cliente, Factura, PDF, Remesa), each with its four counters, the badge
      reads `Completado`, and no empty area appears. The PDF stage carries zero jobs and correctly
      draws no bar at all. After the progress fix, a stage reporting 1 of 1 fills the whole track.
- [x] 8.4 Launch the SAME period again and confirm exactly ONE error message is presented (the
      shared pipeline's), the table gains no row, and the controls keep the operator's selection.
      Record the message text verbatim in the task note — per D6 it is expected to be the backend's
      English sentence today, and that is not a defect of this change. **PASSES.** Relaunching
      `202610` produced exactly one toast, counted in the DOM (`count: 1`), verbatim:
      `Period "202610" is already billed; delete it before relaunching.` — the backend's English
      sentence, as D6 predicts. The table stayed at five rows and the controls kept
      `octubre de 2026` / `C01`.
- [x] 8.5 Confirm the poll stops: leave the run screen and confirm no further request for that run
      in the network panel; hide the tab and confirm the ticks stop; return and confirm one
      immediate re-fetch. **PASSES in two of three parts live; the third is not observable from an
      automated browser.** Measured by wrapping `window.fetch` and timestamping every operation.
      Baseline: the poll ticks at exactly 3 s and issues THREE separate reads per tick, never
      batched (`FIND@54, Stages@54, Errors@55, FIND@3053, … FIND@27054` — ten clean ticks).
      *Leaving the screen*: after navigating from the run screen to the list inside the SPA, ZERO
      reads for that run over 9 s. *Tab hidden*: on an `IN_PROGRESS` run with
      `document.hidden === true`, ZERO requests over 7 s. *Return*: NOT measurable here — opening a
      second tab in front never fired `visibilitychange` on the watched tab
      (`visibilityEvents: []`), so the automated browser cannot produce the transition. Covered by
      `use-billing-run-polling.spec.ts` "re-fetches immediately when the tab becomes visible again"
      and "does not re-fetch on a visibilitychange that hides the tab". **A human can close this in
      ten seconds** in a foreground browser: open a run in flight, switch tabs, come back.
- [x] 8.6 Delete the month: confirm the dialog names the period and states the deletion is physical,
      that dismissing it sends nothing, and that confirming it leaves the run `CANCELLED` in the
      history and the period launchable again. **PASSES on all four counts.** The dialog reads
      "Borrar la facturación de 202610 / Se eliminarán de forma permanente las facturas, las líneas
      y la remesa del periodo 202610. El borrado es físico e irreversible. Después, el mes vuelve a
      ser facturable." Dismissing with Cancelar closed it and sent ZERO operations, counted at the
      fetch layer. Confirming sent exactly three: the registry read, the cancel mutation, the list
      refresh. Read back with SQL: the run stays in history as `CANCELLED`, its six stage rows
      survive, the `biller_billing_period` row for the period is GONE (so the month is launchable
      again) and the remittance was physically deleted (3 rows → 2).
      **A staleness reported mid-verification was a measurement artifact, not a defect.** The table
      looked stale after the confirm, and the component's state was in fact correct the moment the
      promise resolved (`4:COMPLETED` → `4:CANCELLED`, read straight off `paginated.data()`). The
      pixels lagged because the automated tab was in the background, and a browser does not repaint
      one.
- [x] 8.7 Ask to delete a period that was never billed and confirm the operator is told there is
      nothing to delete and NO request is sent. **PASSES, with the wording of the check corrected.**
      Asked for `202612`: no dialog opened (`periodToDelete: null`, `runToCancel: null`) and the
      operator was told, in Spanish, "No hay nada que borrar para el periodo 202612: ese mes no se
      ha facturado." ONE operation was sent, `BillerGetBillingPeriods` — the registry read that
      DECIDES there is nothing to delete, which the handler cannot avoid and its own doc comment
      already explains. No destructive mutation was sent, which is what this check protects.
- [x] 8.8 With a customer whose simulated-failure switch is on, run the period, and confirm the
      error list shows the simulated label, that Reintentar acts on that customer only, and that the
      run reaches `COMPLETED` once the last error resolves — then confirm the poll restarted for the
      retry and stopped again afterwards. **PASSES on all four counts, after fixing a defect it
      found.** With the switch on, launching `202611` gave run 7, which retried five times and
      settled at `COMPLETED_WITH_ERRORS` with `customers_failed: 1` and one unresolved error on the
      CUSTOMER stage reading `BillerSimulatedFailureError: customer "c21579c8-…" has billing failure
      simulated`.
      **Defect found: the error row could not name its customer.** It rendered a bare dash, and the
      simulated-failure label vanished with it, because both read `error.customer`, and the errors
      query never ASKED for that relation — the fragment selects it, but the resolver only resolves
      a relation the statement requests. Fixed with TDD in a new
      `billing-run-control.service.spec.ts` (red first: "expected undefined to deeply equal
      { customer: true }"). The row now reads `C001 — Cliente Demo Uno` plus
      `Fallo simulado (demo)`.
      With the switch off, Reintentar sent exactly ONE operation,
      `BillerRetryBillingRunCustomerBillingRun`, and nothing else. The poll, idle before the retry,
      restarted immediately (two full ticks of three reads), the run reached `COMPLETED` with zero
      unresolved errors, and then STOPPED: zero operations over the following 10 s with
      `document.hidden === false`.
- [x] 8.9 With an operator holding only `biller.billingRun.get`, confirm the list renders its table
      and offers no launch and no delete, and the run screen offers no retry. **Covered by test, NOT
      measured live — and the live half needs a human.** A restricted session cannot be minted from
      here: `dPermissions` is a snapshot refreshed only at token issuance, so it needs a second
      account, and creating one means entering a password, which is not mine to do. The affordances
      are covered by four component tests that drive the REAL seam — they provide
      `CurrentAccountService` with a restricted permission set and assert the DOM, rather than
      passing a boolean input: "offers no launch control without the launch permission", "offers no
      delete action without the cancel permission", "renders nothing at all for an operator holding
      neither permission", and "offers no retry control without the retryCustomer permission". The
      server-side boundary is `@Auth` on the resolvers and this change does not touch it (D12).

## 9. Verification gates

- [x] 9.1 Full frontend suite green: `pnpm --filter aurora-front test`, foreground, exit code
      captured and recorded. Any pre-existing failure identified as pre-existing by stashing and
      re-running on clean `main`. **GREEN, exit code 0**: 157 test files, 1843 tests, zero failures,
      so no pre-existing failure needed isolating.
- [x] 9.2 Types green: `pnpm --filter aurora-front build`, exit code captured. **GREEN, exit code
      0** — bundle generated in 12.1 s.
- [x] 9.3 **SPEC CONFORMITY** — run in FRESH context, NOT by the implementer, with a READ-ONLY
      verifier (Read/Grep/Glob plus Bash for scoped tests; it never edits code). Walk EVERY
      requirement and EVERY scenario of
      `openspec/changes/add-biller-billing-control-panel/specs/biller-billing-control-panel/spec.md`
      and classify each as implemented, partial or missing, citing `file:line` and the covering
      test. Checked boxes in this file are self-reported and are NOT evidence. Any partial or
      missing item goes back to implementation BEFORE 9.4 runs.
      **Ran read-only in fresh context. NOTHING missing**: all 12 requirements and all 38 scenarios
      implemented, each cited to `file:line` and its covering test. It also confirmed the three
      defects fixed during manual verification are really fixed, and that the two areas verified by
      test rather than live (the tab-visibility branch of the poll, the restricted-operator
      affordances) are covered by GENUINE tests — they drive the real seams and fail when a guard is
      deleted. Six coverage findings came back. **Four are fixed, each proved sensitive by
      reintroducing the defect and watching the test fail:**
      *F1, highest* — the cross-bounded-context fix had no regression guard, and a regeneration
      restores it silently. Added `billing-run.cross-context.spec.ts`; with the column and the
      fragment block put back, two of its three assertions fail.
      *F2* — the whole delete-month flow (R9, five scenarios) was untested, and `onRequestDeleteMonth`
      decided inside the component against this change's own D2. The decision is now
      `resolveRunToCancel` in the pure view file with three tests, and a new
      `billing-run-list.component.spec.ts` covers the eight orchestration paths, including the two
      that must send NOTHING. Removing the nothing-to-delete guard fails "sends NO mutation for a
      period that was never billed".
      *F3* — the progress-bar fix was guarded by arithmetic only: rebinding the template to the old
      `[value]="jobsCompleted" [max]="jobsTotal"` passed all 71 tests. The stepper spec now asserts
      the rendered `aria-valuenow`; with the old binding it fails "expected '1' to be '100'".
      *F4* — two vacuous assertions, exactly what this gate exists to catch. `it('shows the run
      state')` only asserted that an unconditional `div` existed, and was the sole coverage of
      scenario 4.1; it now asserts the badge's rendered label, and breaking `[status]` fails it. The
      second asserted a `data-testid` that exists nowhere in the codebase and could never fail.
      **Two are recorded as deferred follow-ups in `design.md` rather than built**: no guard that the
      module's i18n keys exist in both bundles (all 65 audited and present today; a bundle-diff test
      is a new CATEGORY of test and is not mine to create on my own initiative), and a run deleted
      from under an open screen being polled forever (a consequence of D4's "never blank the screen",
      so it is a known choice). Module spec set after the fixes: 8 files, 87 tests, exit 0.
- [x] 9.4 **`judgment-day`** (Complex tier) — blind dual review in FRESH context, NOT by the
      implementer. Require each judge to assess TEST QUALITY, not presence: for every new test, would
      it FAIL if the logic it covers were broken? A test that passes regardless, or that asserts a
      mock, is a finding to fix. Apply confirmed fixes, then re-judge.
      No `/security-review` task: the change touches no security surface — no guard, no permission
      definition, no endpoint, no secret, no upload, no raw query, no token or session handling. The
      permission checks are client-side affordances over permissions the session already carries;
      `@Auth` on the resolvers remains the boundary and is untouched (D12).
      **Two blind judges, two rounds. Round one: seven defects both judges confirmed, all fixed;
      three raised by one judge each, verified before acting.** The heaviest was not in this
      change's own code: the launch stop-gap applied on the backend was **inert**, and its comment
      named a cause it did not have. Both judges traced the read path independently — the launch
      resolver passes no constraint, `findById` substitutes an empty one, and the Drizzle `with`
      clause derives only from the statement's own relations — so the handler is REVERTED and
      byte-identical to `main`. `docs/PRD-RELACIONES-CRUZADAS.md` is corrected on fresh
      measurements, including its "a list degrades quietly" claim: the same shape of request returns
      one row with no error in `business-partner-portal` and rejects the whole page in `biller`,
      both measured on the running app, and what decides which is NOT known. The document now names
      its hypothesis and says it is unconfirmed. Also fixed in round one: the run screen's poll
      never returned to rest after a retry; the list's poll had no failure budget, so a downed API
      meant an error toast and an unhandled rejection every three seconds; the cycles read sat
      behind a permission the code merely ASKED for, racing the async account load; one message
      covered an empty customer master, an unread one and a refused read alike; the cycle control
      had no accessible name; the cross-context guard could be satisfied by its own detector doing
      nothing; and a launch-refusal test asserted a value that was already false before the call.
      **Round two — the scoped re-judgment found that the poll fix had introduced its own defect,
      and both judges agreed.** The retry handler never writes the run state (a run keeps
      `COMPLETED_WITH_ERRORS` while any customer is unresolved), so a one-reading policy disarmed the
      poll while the retried job was still running, and the restart affordance is gated on a failure
      state that was not set. The rule is redesigned onto data the tick already carries: the run is at
      rest in that state only when nothing is pending AND an unresolved error remains. **Verifying
      that against the running engine exposed a third case neither judge named** — a retry can land
      BEFORE the restart's own read, leaving no pending job and no unresolved error, which is a run
      the rollup is about to move rather than one at rest; the rule covers it, with a test. Round two
      also fixed: the list's budget could never be refilled, so a nine-second blip killed the live
      refresh for the visit; the self-destroying effect destroyed itself BEFORE its reads, which
      re-registers a dead node as a live consumer of an app-scoped service and retains the component
      for the session; `for="billing-run-cycle"` pointed at a custom element instead of the select's
      inner button (`buttonId` is the seam, as ten other selects in this repo already show); the
      failure message was shown during a NORMAL load, recreating the same class of falsehood in the
      opposite direction; three `resolveRunToCancel` tests had been deleted as collateral; the
      permission-race test never flushed while the account was unsettled, so it survived deleting the
      very guard it existed for; and the cross-context guard would have flagged the harmless FK
      scalar. Every fix in both rounds was proved by reintroducing the defect and watching a named
      test fail. Four findings are recorded as deferred follow-ups in `design.md` rather than built.
      Module set 8 files / 107 tests; full suite 1880 tests; build green.

## 10. Close the change

- [x] 10.1 Regenerate the packager mirror LAST, after every source edit is final:
      `node scripts/packager/publish.mjs`, then `pnpm test:packager` green. Never hand-edit
      `packages/cli/src/templates/**`. This change touches no mirrored path, so a no-op diff is the
      expected result — running it is the cheap guard the CI drift gate expects, not a hunch.
      **Done, and the prediction in this task was WRONG — which is precisely why the guard is run
      rather than reasoned about.** The publish is not a no-op: `docs/` IS a mirrored path, so
      `docs/PRD-RELACIONES-CRUZADAS.md` was copied into
      `packages/cli/src/templates/monorepo/docs/`. That is the only diff, and it is the mirror doing
      its job. `node scripts/packager/publish.mjs` exited 0 across all 13 packager scripts;
      `pnpm test:packager` exited 0 with 163 tests over 21 suites, including the drift-check
      lockstep test.
      **Run a SECOND time, and this task's own position in the list is the reason.** "LAST, after
      every source edit is final" cannot be satisfied at 10.1 when 10.4 still has to promote the
      business rules: `pnpm br:generate` rewrites `blueprint/business-rules-index.json` and
      `docs/business-rules/INDEX.md`, and BOTH are mirrored paths. The CI drift gate on PR #91
      caught exactly those two files and was right to. Re-published after the promotion; the gate is
      clean and `pnpm test:packager` is green again. **The mirror step belongs after the rule
      promotion, not before it** — worth carrying into the next change's task list rather than
      re-discovering it in CI.
- [x] 10.2 Commit on `feat/biller-billing-control-panel` with Conventional Commits, and open the PR
      to `main` per `superpowers:finishing-a-development-branch`. Verify: the PR body links this
      change directory and states the backend scope is zero.
      **Done: PR #90.** Ten conventional commits. The body links this change directory and states
      the backend scope is zero, with the evidence: `git diff origin/main...HEAD -- backend blueprint`
      is EMPTY, and `packages/` carries one file only because the packager mirrors `docs/`. It also
      records that a backend line was changed mid-branch and reverted, since the branch history
      carries both commits and a reader deserves to know which one stands.
- [x] 10.3 `/opsx:archive` the change once the PR is merged. Verify: the delta spec is promoted to
      `openspec/specs/biller-billing-control-panel/spec.md` with its `## Purpose` intact.
      **Done after PR #90 merged as `9a47a309e`.** The capability is new, so the whole delta was
      `## ADDED Requirements` and the promotion is the delta minus that header: `## Purpose` intact,
      `## Requirements` in its place. `openspec validate biller-billing-control-panel --type spec
      --strict` reports it valid. (`--specs --strict` over the whole tree reports 62 passed and 94
      failed; that is the repository's pre-existing state, unrelated to this promotion.) The change
      directory moved to `openspec/changes/archive/2026-09-07-add-biller-billing-control-panel`,
      `.openspec.yaml` with it, and no active change remains for this work.
      **The promoted spec is NOT a verbatim copy, and that is deliberate: a main spec records what
      the system does, not what was planned.** The review rounds changed observable behaviour twice,
      so two requirements were amended as they were promoted. The cycle control's master now has
      THREE states rather than two — read with cycles, read and empty, not known — with two new
      scenarios, because only the middle one licenses a claim about the customer master. And the
      poll's rest rule no longer judges `COMPLETED_WITH_ERRORS` from the run state: the engine keeps
      a run in that state while a retried customer is re-processed, so the spec now says the counters
      decide, with three scenarios covering rest, a retry followed until it lands, and a terminal run
      stopping even when a sibling read keeps failing. The old prose ("its poll is at rest until a
      retry restarts it") described the round-one fix that round two proved wrong.
- [x] 10.4 `/business-rules:promote` immediately after the archive — the proposal declares one
      `extiende` (BR-BILLER-005) and two `Nuevas` rules under `biller/billing-run`, so the catalog
      goes out of sync if this is skipped. Fill each new rule's body by hand (the script scaffolds
      it as `state: proposed` with `[VERIFICAR]` markers; it never auto-fills the statement or the
      case table), then `pnpm br:generate && pnpm br:validate` green before committing.
      **Two traps checked against `scripts/business-rules/promote.ts` BEFORE the run, so the
      post-merge session does not discover them the hard way.** (1) The parser reads the section as a
      BULLET LIST, not a table — this proposal's is a list, so the eight `mantiene`/`extiende`
      actions and the two `Nuevas` will be seen. (2) It matches each action on ONE line
      (`/—\s*(.+)$/`), and both `Nuevas` titles wrap over three lines because Prettier reflows
      markdown at 100 characters. **The scaffolded titles will therefore arrive TRUNCATED**
      mid-sentence ("…el fallo de un cliente cuyo"). That is not a reason to unwrap the bullets — a
      one-line title would just be reflowed again — it is a reason to expect it: the statement is
      written by hand in this same step anyway, per the instruction above. The `BR-BILLER en
      \`biller/billing-run\`` prefix shape IS accepted by the parser (verified at
      `promote.ts:79-81`), so the two new rules will land under the right aggregate.
      Run `--dry-run` first: the archived path is what the script reads, so this cannot be rehearsed
      before 10.3.
      **Done, and the dry run confirmed both predictions exactly.** It reported 8 actions applied
      (one `extiende`, seven `mantiene`) and 2 new rules to scaffold — so the bullet list was read —
      and it printed both new titles TRUNCATED at the line break, verbatim: "El panel etiqueta como
      simulado el fallo de un cliente cuyo" and "Borrar la facturación de un mes exige una
      confirmación". The real run created **BR-BILLER-026** and **BR-BILLER-027** in
      `blueprint/biller/business-rules/billing-run.md`.
      Both bodies were then written by hand and both carry the full statement rather than the
      truncated one: 026 (`informational`) extends BR-BILLER-005's labelling obligation from the
      customer form to the run's error list, with five cases — including the one this change's own
      review uncovered, where the relation is not requested and the rule is broken SILENTLY, with no
      error and no visible gap; 027 (`blocking`) governs the month-deletion confirmation, with seven
      cases covering the two paths that must send nothing at all. Every `Implementa` citation is a
      real `file:line`, every `Tests` citation a real test name, and both carry
      `Reglas relacionadas`. BR-BILLER-005 gained its back-link to 026, which the script explicitly
      leaves to a human.
      Zero `[VERIFICAR]` markers remain and neither rule is left `proposed`.
      `pnpm br:generate` → 109 rules (97 active, 12 derogated, **0 proposed**) over 34 files;
      `pnpm br:validate` → 0 errors, 0 warnings.
- [x] 10.5 Land the three backlog tasks this work produced. **Done in this same branch rather than
      handed over**: `.backlog/` is tracked in `main`, so no manual move is needed. T-2 (the IAM
      account form) and T-3 (seeded permissions assigned to no role) go as written. **T-4 was
      REWRITTEN, because it carried the diagnosis this change later disproved.** It claimed the
      launch mutation fails and no run is created; both are false. Its title, description,
      acceptance criteria and notes now describe the generator defect that is actually there, point
      at `docs/PRD-RELACIONES-CRUZADAS.md`, record that the origin is confirmed rather than
      suspected (`relations-builder.ts:146`), and state that the local patch protects one module of
      eighteen. Its first acceptance criterion is now the open question: what decides whether a case
      fails loudly or silently.
