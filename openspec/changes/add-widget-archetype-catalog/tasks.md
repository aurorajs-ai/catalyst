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

- [ ] 4.1 Decide the final 4-6 validation widgets (e.g. OAuth active-tokens count → Stat; logins/day → Chart line; recent accesses → Table; HUB apps-by-status → Chart bar) and record which API operation each needs.
- [ ] 4.2 For each widget needing an aggregation not yet generated: remove the op from `excludedOperations` in `cliter/<bc>/<aggregate>.aurora.yaml`, run `catalyst generate`, and confirm the generated resolver carries an appropriate `@Auth` (schema-first; see `catalyst-cli`/`catalyst-schema`).
- [ ] 4.3 Author each validation widget's BC data source + `define*Widget` definition, setting `permission` to mirror the consumed op(s) `@Auth` (require-all where multi-op). If any widget cannot be expressed via an archetype, record it as the archetype boundary and route it to the bespoke path.
- [ ] 4.4 Add i18n title + description keys for all new widgets in the `dashboard` scope (`public/i18n/dashboard/{en,es}.json`); set `iconUrl` (CDN) per widget.
- [ ] 4.5 Register each BC's widget providers in its `<bc>.widgets.ts` and ensure they are aggregated in `app/aurora-widget.providers.ts` (composition root untouched).

## 5. Adoption ramp — the `catalyst-widget-creator` skill

- [ ] 5.1 Author `frontend/.claude/skills/catalyst-widget-creator/SKILL.md` with the two-path decision gate (fit-archetype declarative vs bespoke-pattern), the "enable op in YAML + `catalyst generate`" step, the volumetry gate, and the "graduate a recurring bespoke shape into an archetype" rule (icons CDN-only via `iconUrl`).
- [ ] 5.2 Register the skill in `frontend/CLAUDE.md` and run `catalyst-update-skill-registry` to sync `REGISTRY.md`.

## 6. Quality gates (before PR)

- [ ] 6.1 `/security-review` (auth surface touched: newly enabled `@Auth`-gated operations + the permission-gating change) and fix confirmed findings.
- [ ] 6.2 Verification gate — `judgment-day` (Complex tier, dual blind review) over the framework diff, with special attention to test quality (each new test must fail if its logic breaks); fix confirmed findings, then re-judge.
- [ ] 6.3 Full frontend suite green (`pnpm --filter aurora-front test`) and `pnpm --filter aurora-front build` type-clean (note: the pre-existing bundle-budget error and the pre-existing graphql-error spec flake are tracked separately).
- [ ] 6.4 Live browser verification of the catalog: archetypes render, search/category filter, refresh, drill-down link, and the CDN-icon fallback — across the validation widgets.
