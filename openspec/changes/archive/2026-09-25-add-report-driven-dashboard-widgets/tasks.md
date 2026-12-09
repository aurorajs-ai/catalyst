> TDD IS ACTIVE for this change (tier Complex). Every task marked **(test)** writes a FAILING test
> first and runs it to see it fail; the following implementation task makes it pass. Scoped
> runners: backend `pnpm --filter aurora-back test -- src/@app/dashboard/` (scope to the file);
> frontend, from `frontend/`, `npx ng test --include=<glob> --watch=false`. Never TDD a file that
> carries the `@aurora-catalyst-generated` header and is fully regenerated.

## 1. Schema and backend persistence (schema-first)

- [x] 1.1 Read `.claude/skills/catalyst-schema/SKILL.md` and add `config` (`type: jsonb`, `nullable: true`) to `blueprint/dashboard/layout-item.aurora.yaml`, with a `description` stating what it is and is not (opaque, widget-owned, per-instance; never read, validated or migrated by the dashboard; ids inside it are soft references resolved by the owning widget, like `widgetId`; dangling references surface as that widget's visible error). Verify the YAML still parses with the next task's generate.
- [x] 1.2 Read `.claude/skills/catalyst-cli/SKILL.md` and run `catalyst generate back module --name=dashboard/layout-item --force`; reconcile every `.origin` hunk by hunk (never `origin accept` on a directory) and revert the BC-scope files (`dashboard.seed.ts` and friends) unless the diff belongs to `config`. Verify `git status` shows no leftover `.origin` and that the field schema, Drizzle schema, DTOs and `dashboard-layout-item.graphql` carry `config`.
- [x] 1.3 Read `backend/.claude/skills/catalyst-schema-migrations/SKILL.md` and run `pnpm db:generate --name add-dashboard-layout-item-config`; verify the new `migration.sql` only adds a nullable jsonb column and `pnpm db:check` exits 0.
- [x] 1.4 Add `config: JSON` (optional) to `DashboardSaveMyLayoutItemInput` in `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql` and regenerate `backend/src/@api/graphql.ts` with `pnpm back:graphql:types`; verify `DashboardSaveMyLayoutItemInput` and `DashboardLayoutItem` in `graphql.ts` both expose `config`.
- [x] 1.5 **(test)** In `dashboard-save-my-layout-layout.handler.spec.ts`, add failing cases: an item sent with `config` reaches `DashboardCreateLayoutItemHandler.main` with that exact value; an item sent without `config` reaches it with `config: null`. Run `pnpm --filter aurora-back test -- src/@app/dashboard/layout/application/save-my-layout/` and see them fail.
- [x] 1.6 Forward `config: item.config ?? null` in `dashboard-save-my-layout-layout.handler.ts` (no validation of its content, no cast; keep BR-DASHBOARD-LAYOUT-001 and the existing guards untouched) and update the handler header comment; verify 1.5 passes.

## 2. Frontend widget contract and dashboard transport

- [x] 2.1 Regenerate frontend GraphQL types (`pnpm front:graphql:types`) and add `config` to `DashboardLayoutItem`/`DashboardSaveLayoutItem` in `frontend/src/app/domains/admin/apps/dashboard/layout/data-access/layout.types.ts` and to the `items` selection of `myLayoutQuery` in `layout.graphql.ts`; verify `layout.graphql.spec.ts` covers the `config` selection (extend it first so it fails without it).
- [x] 2.2 Add the optional config contract to `frontend/src/@aurora/modules/widget/aurora-widget-def.ts` (`version`, `validateConfig(config: unknown, context?: unknown)` returning a valid/invalid result with reasons, lazy `editor`), with generic types only (HR-PORTS-001) and exported through the `@aurora` barrel; verify `pnpm --filter aurora-front build` type-checks.
- [x] 2.3 **(test)** Extend `dashboard.orchestration` specs: `buildSavePayload` sends each item's `config` from a `configByItemId` map and `null` for items without one. See it fail.
- [x] 2.4 Implement the `configByItemId` map in `dashboard.orchestration.ts` / `dashboard.component.ts` (seeded from `my-layout`, updated on add/reconfigure/delete); verify 2.3 passes.
- [x] 2.5 **(test)** Add `dashboard.component.spec.ts` cases: `inputsFor` returns exactly `def.inputs` for a widget without contract, and `{ ...def.inputs, config, reconfigure }` for one with a contract, each instance receiving only its own `config`. See them fail.
- [x] 2.6 Implement the `inputsFor` merge and the `reconfigure` callback (enters edit mode only when `canEditByWidth()`, then opens the configuration step for that item); verify 2.5 passes.
- [x] 2.7 **(test)** Add catalog-dialog specs: a widget without contract is emitted immediately with `config: null`; a widget with contract shows the configuration step, emits the item with the confirmed configuration, and emits nothing on cancel. See them fail.
- [x] 2.8 Implement the configuration step in `widget-catalog-dialog.component.ts` (lazy `editor()`, mounted with `ViewContainerRef.createComponent`, `config` input, `confirmed`/`cancelled` outputs) and the tile "Reconfigure" action in edit mode for widgets with a contract; verify 2.7 passes and the reconfigure spec (confirm replaces only that item's config and keeps geometry; cancel changes nothing) passes.
- [x] 2.9 Add the dashboard-scope i18n keys (en, es) for the configuration step and the "Reconfigure" action in `frontend/public/i18n/dashboard/`; verify `dashboard-i18n.spec.ts` (extended first) finds every new key in both languages.

## 3. Relative periods and config validation (pure, reporting area)

- [x] 3.1 **(test)** Create failing specs for the relative-period resolver in `frontend/src/app/domains/admin/apps/reporting/widgets/`: rolling per unit (calendar arithmetic for month/quarter/year), calendar offset 0 (starts at local unit start, ends now) and -1 (whole previous unit), Monday week start, quarter/year boundaries, a DST day, and the previous-period shift (rolling → same length immediately before; calendar → offset one more back). Include the spec scenarios' exact dates.
- [x] 3.2 Implement the pure resolver and shift (no Angular imports; local `Date` arithmetic like `reportDateRange`) producing `{ from, to }` for a `within` filter; verify 3.1 passes.
- [x] 3.3 **(test)** Create failing specs for the three widgets' config validation. Structural (render time): wrong/missing `version`, missing `reportId`, malformed period, empty column lists, Table `limit` outside 1..50, negative `rowIndex`. Columns (after execution): mapped columns absent from the result, Series X not a dimension or Y not a measure. Editor-only: filter key not a declared `dateRange` descriptor with `within`.
- [x] 3.4 Implement the config types and one validation function per widget (structural before execution, columns after execution; the filter-descriptor check runs only when the editor supplies descriptors — the widget never fetches them); verify 3.3 passes.

## 4. Report widgets, editor and registration

- [x] 4.1 Add `frontend/src/app/domains/admin/apps/reporting/report-catalog/data-access/index.ts` exporting `queryReportCatalog` and `makeExecuteReportFn` (HR-BARRELS-004 case 4), and narrow the report parameter of `makeExecuteReportFn`/`buildExecuteReportPayload` to `Pick<ReportDefinition, 'id'>` (they read only `id`; no cast). Verify `execute-report.mappers.spec.ts` (extended first with an `{ id }`-only call) passes, the catalog component still compiles, and `pnpm hr:lint-barrels` reports no deep-path import from the new widgets.
- [x] 4.2 **(test)** Create failing editor specs (fetchers mocked): the report picker lists exactly the catalog reports; choosing a report runs a probe execution and offers only its columns (Series X only dimensions, Y only measures); periods are offered only for declared date filters, rolling or calendar, never fixed dates; confirm is disabled while the widget's validation rejects the draft; the comparison toggle is unavailable with no period.
- [x] 4.3 Implement the shared report-widget editor component (reporting scope, Spartan UI, no free-text ids); verify 4.2 passes.
- [x] 4.4 **(test)** Create failing component specs for the Value widget (fetcher mocked): renders the chosen columns of the configured row; row index beyond the result shows the empty state; comparison executes a second time with shifted periods and shows the delta percentage, none for a zero previous value; sends no sort.
- [x] 4.5 Implement the Value widget (`RefreshableWidget`, periods re-resolved on every run); verify 4.4 passes.
- [x] 4.6 **(test)** Create failing component specs for the Series widget: X dimension categories in row order, one series per Y measure, `line` vs `bar`.
- [x] 4.7 Implement the Series widget over `AuroraChart`; verify 4.6 passes.
- [x] 4.8 **(test)** Create failing component specs for the Table widget: only the chosen columns, at most N rows, rendered with `buildReportColumns`, no sort/filter/pagination controls.
- [x] 4.9 Implement the Table widget reusing `buildReportColumns` and `DataTable`; verify 4.8 passes.
- [x] 4.10 **(test)** Create failing specs for the shared failure states across the three widgets: structural validation failure → "configuration out of date" + "Reconfigure" and NO execution call; execution rejected by selection validation (undeclared filter key) or any other unclassified error → generic error state and no data; column validation failure after execution → out of date and no data; execution not-found → "report unavailable"; forbidden → "not allowed"; too-large sentinel → "result too large"; rendering and refresh issue no catalog query (catalog fetcher mock never called); the "Reconfigure" button invokes the `reconfigure` input; the link targets `/reporting` with `reportId` only.
- [x] 4.11 Implement the failure states and the catalog link in the three widgets; verify 4.10 passes.
- [x] 4.12 Create `frontend/src/app/domains/admin/apps/reporting/widgets/reporting.widgets.ts` registering the three widgets with `provideWidget` (`permission: 'reporting.report.get'`, KPIs/charts/tables categories, Iconify `iconUrl`, lazy `component`, `config` contract) and spread it in `frontend/src/app/aurora-widget.providers.ts`; verify a `reporting.widgets.spec.ts` (written first, like `iam.widgets.spec.ts`) asserts ids, permission, category and the presence of a contract.
- [x] 4.13 Add the widget titles/descriptions under `dashboard.widgets.reporting.*` in `frontend/public/i18n/dashboard/` and the editor/state strings in `frontend/public/i18n/reporting/` (en, es); verify the i18n specs find every key in both languages.

## 5. Catalog link target

- [x] 5.1 **(test)** Extend `report-catalog.component.spec.ts`: with `?reportId=R` and R in the catalog, R is selected once the catalog loads (same path as a card click); an id not in the catalog selects nothing; no parameter behaves as before. See it fail.
- [x] 5.2 Read `reportId` from `ActivatedRoute` in `report-catalog.component.ts` and call `selectReport` for the match after `allReports()` loads; verify 5.1 passes.

## 6. Documentation and harness

- [x] 6.1 Add a section to `frontend/.claude/skills/catalyst-widget-creator/SKILL.md` on declaring a per-instance config contract (version, validation with its two phases, lazy editor with `config` input and `confirmed`/`cancelled` outputs, the `config`/`reconfigure` inputs the widget receives, visible out-of-date state, no migration between versions), pointing at `reporting/widgets/` as the worked example; verify the section exists and cites real paths.
- [x] 6.2 Run the `catalyst-update-skill-registry` skill after 6.1; verify `.claude/skills/REGISTRY.md` reflects the edited skill and no drift remains.

## 7. Verification gates

- [x] 7.1 Run the scoped suites and repo checks: `pnpm --filter aurora-back test -- src/@app/dashboard/`, the frontend `npx ng test --include=...` globs of every spec touched above, `pnpm --filter aurora-front build`, `pnpm db:check`, `pnpm hr:lint-barrels`, and Prettier on the diff; verify all pass.
- [x] 7.2 SPEC CONFORMITY — in FRESH context, NOT the implementer, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests only): walk EVERY requirement and scenario of the change's delta specs (`report-widgets`, `dashboard-widget-framework`, `dashboard-composition`, `report-viewer`) and classify each as implemented, partial or missing with evidence (file:line and the covering test); also map T-199's five acceptance criteria to that evidence. Checked boxes here are not evidence. Any partial or missing item goes back to implementation before 7.3.
- [x] 7.3 FINAL verification — in FRESH context, NOT the implementer: `judgment-day` with two blind judges over the change's diff; the orchestrator verifies every severe finding against the code, fixes verified findings, and runs one scoped re-judge of the fixed hunks. Judges must check test quality ("would this test fail if the logic broke?").

## 8. After archive

- [x] 8.1 After `/opsx:archive`, run `/business-rules:promote` (with `--dry-run` first) to crystallize the three new rules declared in the proposal (`dashboard/layout` and `reporting/report` with prefix `BR-REPORT`); fill each scaffold's body, set it `active`, and verify `pnpm br:generate && pnpm br:validate` leaves zero `proposed` rules.
