<!--
TDD ACTIVE for this change. Follow superpowers:test-driven-development (red → green → refactor):
write the FAILING test first, see it fail, THEN the implementation.
Test runners (scoped, never the whole suite):
  backend:  pnpm --filter aurora-back test -- <file>
  frontend: pnpm --filter aurora-front test -- <file>
Exemptions: @aurora-catalyst-generated files (edited mechanically, .origin reconciles) and pure
wiring (module spreads, barrels, navigation entries, i18n keys, graphql SDL).
GATES: this change ADDS security surface (2 mutations + 1 query + 2 permissions + @Auth wiring)
→ /security-review task (FRESH context) MANDATORY before the final verification gate.
Tier: Complex → final gate is judgment-day (dual review, FRESH context).
Resolver classes decorated with @Auth are NOT unit-tested (Jest+ESM limitation): handlers are
tested directly; resolvers are covered by code review + e2e acceptance.
-->

## 1. Backend — pure evaluators (TDD)

- [x] 1.1 [TEST] Specs for `evaluateKillCriteria` in `@app/gap-finder/judgment/domain/evaluators/`: auto+complete triggers above/below threshold against latest-study metric; `metric: 'price'` resolves against live quote; `auto: false` → MANUAL never evaluated; missing metric in study or missing quote → UNMEASURABLE (never fabricated); empty/null killCriteria → empty result
- [x] 1.2 [IMPL] `kill-criteria.evaluator.ts` (pure function, no DI)
- [x] 1.3 [TEST] Specs for `evaluatePriceRange`: in-range, out-of-range with distance to nearest edge, no range (TIMING wait) → null, no quote → null
- [x] 1.4 [IMPL] `price-range.evaluator.ts`
- [x] 1.5 [TEST] Specs for `computeLatentPnl` and `computeRealizedPnl`: signed math, percentage, rounding to schema scale (2/4 decimals — FieldSchema decimal handler rejects unrounded floats), missing quote → null (latent only)
- [x] 1.6 [IMPL] `latent-pnl.ts` + `realized-pnl.ts`
- [x] 1.7 [TEST] Specs for `isEarningsNear`: inside/outside 7-day window, null nextEarnings → false
- [x] 1.8 [IMPL] `earnings-window.ts` with `EARNINGS_ALERT_WINDOW_DAYS = 7`

## 2. Backend — judgment flow: record decision (TDD)

- [x] 2.1 [IMPL] `domain/judgment.types.ts` — polymorphic RecordDecisionInput (discriminated by outcome), response types, evaluated-snapshot types (mechanical type authoring; exercised by the handler tests below)
- [x] 2.2 [TEST] Specs for `RecordDecisionHandler` dispatch: DISCARD→discard sub-handler, WAIT→wait, ENTER→enter, unknown outcome → typed error, nothing persisted; per-outcome invariant pre-validation (DISCARD requires discardCategory; WAIT requires waitKind and, if VALUATION, low<high; ENTER requires price>0, quantity>0); priceAtDecision resolved from ProfileProvider before opening the tx; source down → 503-mapped error, nothing persisted (calque LaunchStudyHandler.mapSourceError)
- [x] 2.3 [IMPL] `application/record-decision.handler.ts` (composite: pre-validate → resolve price → `db.transaction` → dispatch with tx in `handlerMeta.repositoryOptions.transaction`)
- [x] 2.4 [TEST] Specs for the three sub-handlers: discard (1 create), wait (decision + watchlist-item WAITING within the SAME tx), enter (decision + position OPEN + position-event ENTRY within the SAME tx); dependent-write failure → whole rollback (assert via tx mock); ENTER converts WAITING|ALERTED watchlist item of the company to CONVERTED; DISCARD archives it; benchmarkMarket defaults 'SPY'
- [x] 2.5 [IMPL] `discard/record-discard.handler.ts`, `wait/record-wait.handler.ts`, `enter/record-enter.handler.ts` — delegating to the GENERATED create/update handlers (keeps @ApplySchema = BR-GAPFINDER-001 enforcement, auditing) with the threaded transaction

## 3. Backend — judgment flow: close position + snapshot (TDD)

- [x] 3.1 [TEST] Specs for `ClosePositionHandler`: OPEN + ENTRY-event guard (already CLOSED or missing ENTRY → rejected, nothing appended); appends EXIT event (never updates events — BR-GAPFINDER-002); updates position CLOSED with closedAt, exitReason (all 6 enum values accepted), exitKillCriterion only when KILL_CRITERION, realizedPnl/Pct computed and rounded; benchmark/alpha fields left NULL; single transaction
- [x] 3.2 [IMPL] `application/close-position.handler.ts`
- [x] 3.3 [TEST] Specs for `SurveillanceSnapshotHandler`: composes active watchlist (WAITING|ALERTED) + OPEN positions with relations; ONE getProfile call per distinct ticker; per-ticker source error → degraded row (null quote/evaluations, degraded flag) without failing the query; evaluations delegate to the phase-1 evaluators
- [x] 3.4 [IMPL] `application/surveillance-snapshot.handler.ts`

## 4. Backend — transports, permissions, wiring (mechanical, NO TDD)

- [x] 4.1 [IMPL] `@api/gap-finder/judgment/graphql/gap-finder-judgment.graphql` — SDL: RecordDecision input (polymorphic by outcome) reusing schema enums, ClosePosition input, SurveillanceSnapshot types; regenerate `@api/graphql` codegen types
- [x] 4.2 [IMPL] Slim resolvers (parse → handler.main → return; NO dispatch in transports — HR-FLOWS-001): `gap-finder-record-decision.resolver.ts` + `gap-finder-close-position.resolver.ts` with `@Auth('gapFinder.judgment.create')`, `gap-finder-surveillance-snapshot.resolver.ts` with `@Auth('gapFinder.judgment.access')`; HandlerMeta from @Timezone/@Auditing (calque pipeline resolvers)
- [x] 4.3 [IMPL] Barrels (`@app/gap-finder/judgment/index.ts` → GapFinderJudgmentHandlers; `@api/gap-finder/judgment/index.ts` → GapFinderJudgmentApiResolvers) and barrel-and-spread into the generated `gap-finder.module.ts` with a MANUALLY MAINTAINED docblock note (HR-MODULES-001, HR-CODEGEN-001)
- [x] 4.4 [IMPL] Seed `gapFinder.judgment.access` + `gapFinder.judgment.create` in GapFinderSeeder with `roleIds: []` (manual role wiring via IAM panel — project convention)

## 5. Backend — surveillance cron (TDD on the service)

- [x] 5.1 [TEST] Specs for `GapFinderSurveillanceService`: loads WAITING items + OPEN positions, one profile call per distinct ticker; WAITING→ALERTED on range hit / measurable kill trigger / earnings within 7 days; triggeredAt stamped on the fired jsonb entry ONLY when absent (idempotent re-run, full-array read-modify-write via generated update handler); source error per ticker → honest skip (no writes for that company, warn log, run continues); NEVER touches outcome/positions/other statuses (no auto-execution); ALERTED never reverts
- [x] 5.2 [IMPL] `@app/gap-finder/shared/services/gap-finder-surveillance.service.ts` (reusing phase-1 evaluators)
- [x] 5.3 [IMPL] `gap-finder-surveillance.scheduler.ts` — thin: `@Cron('0 6 * * *', { name: 'gap-finder-surveillance', timeZone: 'UTC' })`, env gate `GAP_FINDER_SURVEILLANCE_ENABLED !== 'false'`, session advisory lock id 553214789, delegate to service (calque northwind-stock.scheduler)
- [x] 5.4 [IMPL] Add `ScheduleModule` (WITHOUT forRoot — already registered in OAuthModule, see sap-event-mesh.scheduler docblock rule) to `gap-finder.module.ts` imports; register scheduler + service as providers (not exported)

## 6. Backend — e2e acceptance

- [x] 6.1 [TEST] `backend/test/acceptance/gap-finder/judgment.e2e-spec.ts`: happy path per outcome (DISCARD/WAIT/ENTER aggregate counts); rejection without comment / priceAtDecision-source / studyId **citing `@rule BR-GAPFINDER-001`** (the rule's Tests section explicitly demands this test from the first hand-written decision-creating flow); ENTER converts active watch; close-position happy path + realized P/L; 401/403 without `gapFinder.judgment.create` (dPermissions.all seed pattern)

## 7. Frontend — decisions view (TDD on derives and gating)

- [x] 7.1 [IMPL] Route `decisions` + `decisions/:studyId` in `workbench.routes.ts` (selector-before-detail pattern) with study resolver for the param variant; navigation item «Decisiones y watchlist» (`lucideListChecks`, after Informe) in `workbench.navigation.ts` gated by `gapFinder.judgment.access`
- [x] 7.2 [TEST] Specs for page derives: WorkbenchState mapping (loading/error/empty/degraded/normal — degraded when any snapshot row is degraded), days-waiting derive from createdAt, latent P/L color mapping, sin-dato when quote missing
- [x] 7.3 [IMPL] `decisions.page.ts` — calque evolution.page.ts (listContainerClass('standalone'), transloco scope, WorkbenchPageHeader + WorkbenchPageShell, breadcrumbs, page owns strings/derives); data via `gapFinderSurveillanceSnapshot` (data-layer) + resolver study
- [x] 7.4 [TEST] Specs for DecisionFlow gating: 3 exclusive branches; Confirmar disabled until branch validates (comment always; category for Descartar; VALUATION low<high or TIMING rationale for Esperar; price>0 & quantity>0 for Entrar); emits the single record mutation payload
- [x] 7.5 [IMPL] `decision-flow.component.ts` + `kill-criteria-editor.component.ts` + `interest-range-input.component.ts` (dumb, page-fed; SignalForms-era patterns; context header with study data + live price)
- [x] 7.6 [IMPL] `watchlist-card.component.ts` + `kill-criteria-card.component.ts` + card grid (auto-fit minmax(300px,1fr)); En rango/Fuera de rango/sin-dato badge, range mini-track with price marker, archive action via GENERATED watchlist-item update mutation (no new endpoint)
- [x] 7.7 [TEST] Specs for ExitReasonPicker: renders exactly SIX reasons (schema wins over 5-reason mockup) with Spanish labels; confirm disabled until reason + exit price valid
- [x] 7.8 [IMPL] Positions table (calque report-selector: usePaginatedDataTable + au-data-table + actions cell) + `exit-reason-picker.component.ts` inline close panel wired to `gapFinderClosePosition`
- [x] 7.9 [IMPL] «Decidir» header button in `report.page.ts` (calque goToEvolution → `/gap-finder/workbench/decisions/:studyId`); i18n keys es/en in the `gap-finder` scope (flow, cards, table, six exit-reason labels incl. STOP «Stop / gestión de riesgo», empties, toasts)

## 8. Verification gates (FRESH context — NOT the implementer)

- [x] 8.1 [SECURITY REVIEW] Run `/security-review` over the diff in FRESH context (new mutations + query + permissions + @Auth wiring; cron writes through audited handlers) and fix confirmed findings BEFORE 8.2
- [x] 8.2 [VERIFICATION] Run `judgment-day` (Complex tier, dual blind review) in FRESH context; judge TEST QUALITY explicitly (each new test must fail if its covered logic breaks — no tautological mock-assertions); fix confirmed findings

## 9. Post-archive (business rules)

- [ ] 9.1 After `/opsx:archive`, run `/business-rules:promote` — the proposal declares 4 `Nuevas` (decision atomicity, auto-only kill-criteria evaluation, surveillance-never-auto-executes + watchlist state machine, position close semantics) and 4 `mantiene` (BR-GAPFINDER-001/002/004/019); new IDs start at BR-GAPFINDER-021 (008/009 are historical gaps, never reused)
