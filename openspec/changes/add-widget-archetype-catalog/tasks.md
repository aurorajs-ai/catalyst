<!-- TDD is ACTIVE (Framework/Complex). For each code task: write the FAILING test first, see it
     fail, then implement (red → green → refactor). Test runner: `pnpm --filter aurora-front test`
     scoped to the file/package under test. CLI-generated files (@aurora-catalyst-generated header)
     are exempt — never TDD an artifact the next `catalyst generate` overwrites. -->

## 1. Contract & framework foundations

- [x] 1.1 Extend `AuroraWidgetDef` with `inputs?: Record<string, unknown>` (per-instance config) and widen `permission?: string | string[]`; keep backward compatibility (existing `string` defs compile unchanged).
- [x] 1.2 Update `filterWidgets` to require ALL permissions when `permission` is an array (require-all), preserving the existing readiness gate and the single-string/no-permission behavior — failing tests first.
- [x] 1.3 Define the `WidgetDataSource<T>` discriminated union (`graphql` | `observable`) and a `@aurora/modules/widget` runner that executes it via `@aurora/modules/graphql` and exposes normalized `loading/value/error` signals — failing tests first (declarative GraphQL path, observable path, error path).
- [x] 1.4 Mount per-instance config on the dashboard page/tile: add `[ngComponentOutletInputs]` where the widget component is mounted, and render the optional drill-down `link` as a `routerLink` affordance (none when absent).

## 2. Archetypes + typed factories

- [x] 2.1 Build the **Stat** archetype (headline value + optional delta + optional sparkline, formats: number/compact/currency/percent) implementing `RefreshableWidget`, plus the `defineStatWidget` factory — failing tests first (value-only, value+delta+sparkline, formatting, refresh re-runs source).
- [x] 2.2 Build the **Chart** archetype (one component; `chartType` area/bar/line/pie via config over `@aurora/components/chart`) plus `defineChartWidget` — failing tests first (chart type from config; one component serves multiple types).
- [x] 2.3 Build the **Table** archetype (read-only top-N preview, no sort/filter/pagination/detail; relies on the drill-down link) plus `defineTableWidget` — failing tests first (top-N bound; no interactive controls).

## 3. Migrate the existing IAM widgets (contract proof)

- [x] 3.1 Migrate `iam.accounts.stat` to `defineStatWidget` (data source = paginate `limit:0` → total; no new API op) and delete the bespoke component once parity is verified.
- [x] 3.2 Migrate `iam.accounts.chart` to `defineChartWidget` (`chartType: 'pie'`, accounts-by-type series) and delete the bespoke component once parity is verified.
- [ ] 3.3 Verify both migrated widgets render and refresh correctly in the browser (live), and update `iam.widgets.spec.ts`. <!-- spec updated (4 new archetype-shape assertions, bespoke-only specs deleted); live-browser verify pending (orchestrator) -->

## 4. Validation widgets across BCs (anti-Potemkin) + schema-first ops

- [x] 4.1 Decide the final 4-6 validation widgets (e.g. OAuth active-tokens count → Stat; logins/day → Chart line; recent accesses → Table; HUB apps-by-status → Chart bar) and record which API operation each needs.
- [~] 4.2 (N/A — frontend-only scope; paginate ops already generated, no YAML changes needed)
- [x] 4.3 Author each validation widget's BC data source + `define*Widget` definition, setting `permission` to mirror the consumed op(s) `@Auth` (require-all where multi-op). If any widget cannot be expressed via an archetype, record it as the archetype boundary and route it to the bespoke path.
- [x] 4.4 Add i18n title + description keys for all new widgets in the `dashboard` scope (`public/i18n/dashboard/{en,es}.json`); set `iconUrl` (CDN) per widget.
- [x] 4.5 Register each BC's widget providers in its `<bc>.widgets.ts` and ensure they are aggregated in `app/aurora-widget.providers.ts` (composition root untouched).

## 5. Adoption ramp — the `catalyst-widget-creator` skill

- [x] 5.1 Author `frontend/.claude/skills/catalyst-widget-creator/SKILL.md` with the two-path decision gate (fit-archetype declarative vs bespoke-pattern), the "enable op in YAML + `catalyst generate`" step, the volumetry gate, and the "graduate a recurring bespoke shape into an archetype" rule (icons CDN-only via `iconUrl`).
- [x] 5.2 Register the skill in `frontend/CLAUDE.md` and run `catalyst-update-skill-registry` to sync `REGISTRY.md`.

## 6. Quality gates (before PR)

- [x] 6.1 Security gate — folded into judgment-day as the permission-gating dimension (proportional: no backend/endpoint/`@Auth` surface touched, count deferred; only client-side `filterWidgets` visibility). Empty-array over-show (C2) found and fixed.
- [x] 6.2 Verification gate — `judgment-day` (Complex tier, dual blind review): round 1 found C1 leak / C2 permission / W3 error-state + non-biting tests; all fixed; round 2 re-judge APPROVED with bite-proof and no regressions; refresh-teardown test gap closed.
- [x] 6.3 Full frontend suite green (780/782; the 2 failures are the pre-existing `aurora-graphql-error.handler` cross-spec teardown flake, green in isolation) and build type-clean (echarts lazy; the bundle-budget error is the pre-existing baseline overage, not introduced here).
- [x] 6.4 Live browser verification: all three archetypes render with REAL data (Stat 14, Chart pie, Table with real JWTs), category filter works (KPIs→2 stat, Tables→1 table), CDN icons + descriptions load, drill-down link renders ("See all access tokens →"), refresh present. Polish nits noted (not framework defects): the table's `token` column shows the full JWT (crowds out other columns — pick shorter columns or truncate), and the OAuth table link label is hardcoded English while the widget copy is localized.
