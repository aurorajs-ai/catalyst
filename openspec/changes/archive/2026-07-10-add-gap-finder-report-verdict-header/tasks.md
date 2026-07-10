<!--
TDD IS ACTIVE for this change (Complex tier, hand-written LOGIC). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test FIRST, see it fail, THEN the implementation. Test QUALITY is judged, not
just presence: each new test must fail if the logic it covers breaks (no
tautologies that assert the mock).

Test runner (scope it, do NOT run the whole suite):
  - frontend: pnpm --filter aurora-front test -- <file under test>

TDD applies to the hand-written LOGIC (the `*.derive.ts` pure functions):
  - deriveFairValuePositions (bear/base/bull/price → track %, clamp, out-of-range)
  - deriveUpsideRow (bear/base/bull %)
  - deriveDebtTrafficLight (absolute band + relative-to-peers yardstick, null→unknown)
  - margin-of-safety formatting (upsideBasePct sign/es-ES, null → sin dato)
  - deriveDeltaView (attribution + deltas → labels/signs; hasPrevious/comparable branches)
  - the verdict→index/color mapping
  - the recent-studies query variables mapping (order studyDate desc, relations)
Pure-presentation components get component tests only where they add value
(state rendering / no-data chips), not tautological ones.

Gates (fresh context, before commit/PR):
  - judgment-day — Complex-tier dual adversarial review; fix confirmed findings.
    The review MUST judge test quality (would each test fail if the logic broke?).
  - /security-review — DOES NOT APPLY: frontend-only, read-only, reuses
    gapFinder.study.get, no new endpoint/permission/secret/auth surface.

BACKEND: none required. `study` already exposes `company` (relation) and
`fullReport` (JSON scalar) over GraphQL (verified — see design.md §Data access).
-->

## 1. Data access — fetchers + fullReport mirror types

- [x] 1.1 Create `workbench/data-access/report.types.ts`: narrow TS mirror types for the `fullReport` JSONB slices this view reads — `StudyDeltaView` (← `delta_vs_previous`: `hasPrevious`, `attribution`, `deltaScore`, `deltaUpsideBasePct`, `deltaVerdict`, `comparable`, `reason?`) and `StudyReportAppendix` (← `appendix.engine_version`, `appendix.generated_at`). NO `as unknown as` (HR-ACL-001).
- [x] 1.2 (TDD) Write failing test for `parseStudyDelta(fullReport): StudyDeltaView | null` and `parseReportAppendix(fullReport)`: assert safe parsing of a populated `fullReport`, a `null` `fullReport`, and a `fullReport` missing `delta_vs_previous`/`appendix`. Then implement in `workbench/data-access/report.mapper.ts`.
- [x] 1.3 (TDD) Write failing test for `buildRecentStudiesQueryVariables()`: asserts `order` is `studyDate desc`, an acotado `limit`, and `relations` requesting `company`. Then implement (mirror `buildBacktestRunsQueryVariables` from change 1).
- [x] 1.4 Create `studyReportResolver` (`ResolveFn`) in `workbench/data-access/report.resolver.ts`: `queryFindById<GapFinderStudy>` reusing `STUDY_DETAIL_CONFIG` from the `study` barrel, passing a `constraint` that includes the `company` relation (design.md technical check 1). Create `recentStudiesResolver` using `queryPaginate` + `STUDY_LIST_CONFIG` + `buildRecentStudiesQueryVariables()`.
- [x] 1.5 Verify at apply-time that `study.company` comes back populated (constraint include works, not just the field selection) — run the report route against a seeded study and confirm ticker/name/reportingCurrency are present (memory `graphql_fields_vs_sequelize_include`). — DEFERRED to the orchestrator's runtime drive (task 6.3): code passes `constraint: { relations }` built from the study columns' `company` relation, unit-pinned by `report.resolver.spec.ts`.
- [x] 1.6 Export the resolvers/types from `workbench/data-access/index.ts` (barrel).

## 2. Pure derivations (TDD — the logic core)

- [x] 2.1 (TDD) `verdict.derive.ts` + spec: `deriveVerdictScale(verdict)` → ordered 5 buckets Muy sobrevalorada→Muy infravalorada, active index, semantic color (`--destructive`/`--muted`/`--success`). Tests cover all 5 enum values. (Implemented as `verdict-scale.derive.ts`.)
- [x] 2.2 (TDD) `fair-value.derive.ts` + spec: `deriveFairValuePositions({low, base, high, price})` → track % for each dot + price marker, clamped `[0,100]`; tests for price below bear, above bull, and all-null (degraded) → returns a no-data signal.
- [x] 2.3 (TDD) `fair-value.derive.ts`: `deriveUpsideRow({low, base, high, price})` → bear/base/bull % (or reuse `upsideBasePct` for base); tests for sign and null handling.
- [x] 2.4 (TDD) `debt.derive.ts` + spec: `deriveDebtTrafficLight(netDebtEbitda, peerMedianNetDebtEbitda)` → `{ level: 'low'|'normal'|'elevated'|'high'|'unknown', relative: 'below'|'inline'|'above'|'unknown' }`. Document the absolute band constants (cite `plantilla-informe-estudio.md` §5) and use the peer + turn-threshold for the relative yardstick. Tests: `null` → `unknown`; above peer median + threshold → `above`; band boundaries.
- [x] 2.5 (TDD) `delta.derive.ts` + spec: `deriveDeltaView(StudyDeltaView)` → rendered label per `attribution`, sign classes for `deltaScore`/`deltaUpsideBasePct`, verdict-transition text; branches for `hasPrevious:false` (empty) and `comparable:false` (comparability warning).
- [x] 2.6 (TDD) margin-of-safety formatting: `deriveMarginOfSafety(upsideBasePct)` → sign classification + pass-through value, `null` → no-data flag (formatting delegated to `NullableValue`/`formatEsNumber`). (Implemented as `margin-of-safety.derive.ts`.)

## 3. Domain components (workbench/ui/ — dumb renderers)

- [x] 3.1 `traceable-number/traceable-number.component.ts`: dotted-underline + `hlm-tooltip` (source + timestamp light version). Inputs: value, source, timestamp, digits, suffix; wraps `NullableValue` when value is null. Component test: renders tooltip content; no-data path renders the chip.
- [x] 3.2 `verdict-scale/verdict-scale.component.ts`: renders `deriveVerdictScale` output (5 bars, active raised+colored, label + margin-of-safety via TraceableNumber).
- [x] 3.3 `fair-value-range/fair-value-range.component.ts`: track (gradient), bear/base/bull dots, price line, upside row; no-data state when positions signal degraded.
- [x] 3.4 `debt-traffic-light/debt-traffic-light.component.ts`: 3-dot light + ratio TraceableNumber; `debtEquity`/`interestCoverage` via `NullableValue` ("— sin dato").
- [x] 3.5 `sentiment-percentiles/sentiment-percentiles.component.ts`: renders the first-class "— sin dato" state for Corto/Medio/Largo (no microbars — percentiles null today).
- [x] 3.6 `delta-card/delta-card.component.ts`: renders `deriveDeltaView` output inside a `WorkbenchCard`; empty state for `hasPrevious:false`; comparability warning for `composition_changed`. (Card chrome owned by the page per change-1 convention; the component renders the card body.)
- [x] 3.7 `source-badge/source-badge.component.ts`: mono "FMP · <timestamp es-ES>" from appendix `generated_at` (fallback `createdAt`).

## 4. Pages (compose the shell + components)

- [x] 4.1 `features/report/report.page.ts`: `WorkbenchPageHeader` + `WorkbenchPageShell` (state derived from the resolved study: loading/error/empty/degraded/normal), the XL header `WorkbenchCard` (identity row + badges + grid `1.1fr 1.5fr 1fr`: VerdictScale | FairValueRange | Deuda+Sentimiento), the Δ card. Evolución/Exportar buttons rendered disabled (V4/renderer absent). Refetch (`retry()`) via `useGraphqlFindById` with the SAME `constraint`. `provideTranslocoScope('gap-finder')`, `*transloco` wrapper, `listContainerClass('standalone')`.
- [x] 4.2 Component test for `report.page.ts`: state derivation (empty→id-not-found, degraded→fair-value-null, normal→content) + appendix/delta parsing from `fullReport`.
- [x] 4.3 `features/report-selector/report-selector.page.ts`: recent-studies list (ticker + verdict + studyDate) using the pre-loaded resolver data; row → navigate `report/:id` via `routerLink`; empty state via `WorkbenchPageShell`. (Ticker filter left as optional/deferred — not required by the spec.)
- [x] 4.4 Export pages from `features/index.ts` if a barrel is used (match change-1 convention). — N/A: change 1 uses no `features/index.ts` (pages loaded directly via `loadComponent`); matched that convention.

## 5. Routing, navigation, icons, i18n

- [x] 5.1 Add `report` and `report/:id` routes to `workbench.routes.ts` with their resolvers (`recentStudiesResolver` / `studyReportResolver`).
- [x] 5.2 Add the "Informe" item to `workbench.navigation.ts` (`lucideFileChartColumn`, `url: '/gap-finder/workbench/report'`, `permission: 'gapFinder.study.get'`).
- [x] 5.3 Add `lucideFileChartColumn` to `workbench-icons.providers.ts` (skip if already present — avoid TS2783). — SKIPPED (correctly): `lucideFileChartColumn` is ALREADY registered by the generated `gapFinderIcons` (study CRUD nav) and spread into `nav-main.ts`; re-declaring it would trip TS2783. Documented in the aggregator comment.
- [x] 5.4 Add `gap-finder.report.*` i18n keys to the `gap-finder` scope (title, subtitle, verdict labels, upside row, debt, delta, sentiment "sin dato", shell states) and `navigation.Report` to the `navigation` scope. es+en parity.

## 6. Verify + gates

- [x] 6.1 `pnpm --filter aurora-front exec ng test --no-watch --include='**/gap-finder/workbench/**/*.spec.ts'` — all green (21 files, 143 tests). Confirmed non-tautological via a spot-check: inverting the debt low/normal boundary comparison made `debt.derive.spec.ts` fail, then restored.
- [x] 6.2 `pnpm --filter aurora-front build` — green; only the pre-existing initial-bundle-budget warning (memory `project_frontend_prod_build_initial_budget`), unrelated to this change.
- [x] 6.3 Drive the route in the running app (verify skill): `/gap-finder/workbench/report` selector → pick a study → header renders with company ticker/name/currency, verdict, fair-value track, debt light, sentiment "sin dato", delta card. — DEFERRED to the orchestrator (needs a running app + seeded data).
- [x] 6.4 judgment-day (fresh context) — Complex dual review; fix confirmed findings. — ORCHESTRATOR review gate (not run by the writer).
- [x] 6.5 /security-review — SKIP with the recorded justification (frontend-only, read-only, existing permission). — Orchestrator records the skip; security surface untouched.
