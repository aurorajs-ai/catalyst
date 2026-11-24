## Why

A dashboard widget cannot consume the data of a report the user picks: `dashboard/layout-item`
stores only `widgetId` and the grid geometry, so a placed instance has nowhere to keep which report
it is bound to (`blueprint/dashboard/layout-item.aurora.yaml`). The report engine already covers its
side since T-195 (execution by `reportId`, declared cube filters, typed `columns`/`rows`, catalog
visibility and cube permissions), so the missing piece is per-instance configuration on the
dashboard plus widgets that execute a report.

## What Changes

- New nullable `config` field (jsonb) on `dashboard/layout-item`. The dashboard stores it, returns
  it and forwards it to the widget **opaquely**: it never reads, validates or migrates it. Existing
  items keep `config = null` and behave exactly as today.
- `save-my-layout` (`DashboardSaveMyLayoutInput` / `DashboardSaveMyLayoutItemInput`) carries
  `config` per item and `dashboardMyLayoutLayout` returns it. The backend does not validate `config`;
  a bad configuration only breaks its owner's own tile, visibly.
- The `@aurora` widget contract (`AuroraWidgetDef`) gains an optional per-instance **config
  contract**: a `version` number, a validation function and a lazy editor component. The widget
  registry (`AURORA_WIDGET` / `provideWidget`) is the catalog of these contracts; there is no schema
  catalog in the database and no new validation dependency.
- The dashboard page merges the instance `config` into the inputs of the mounted widget; the widget
  catalog dialog gains an optional configuration step (only for widgets that declare a contract);
  the same editor is reused by a "Reconfigure" action.
- Three report-driven widgets owned by the reporting frontend area and registered through
  `provideWidget`: **Value** (one row, N columns, optional comparison with the previous period as a
  delta percentage), **Series** (one dimension on X, one or more measures on Y, line or bar) and
  **Table** (a subset of columns, top N rows). The editor offers only reports from the user's
  catalog and only columns the report returns; it never accepts free text.
- Relative periods for the cube's declared date filters: `rolling` (last N units up to now) or
  `calendar` (current period to date, or the previous complete period), units day to year, weeks
  starting on Monday. They are resolved at every execution into a half-open `from`/`to` in the
  user's timezone and sent through the existing `within` operator. The backend does not change for
  this.
- Failure states are visible, never silent: a configuration that fails validation (its structure
  before executing, or its column mapping against the result) shows "configuration out of date"
  with a "Reconfigure" action and renders no data; a report the user no longer sees (not-found), a
  forbidden cube, the too-large sentinel, or any other execution rejection (such as a filter key
  the cube no longer declares) show a visible error state. The widget does not query the catalog at render time: the execution is the
  check for visibility, permissions and filter keys.
- Clicking a report widget opens the reporting catalog with that report selected: the catalog reads
  `?reportId=` on load and selects it.
- The `catalyst-widget-creator` skill documents how a widget declares a per-instance config contract
  and its editor.

### Out of scope

- Opening the report from the widget WITH the widget's period applied (deferred item "4b"). Reason:
  it duplicates the relative-period resolution inside the viewer and only pays off on demand. Entry
  point when it is picked up: `ReportFilterFormComponent`
  (`frontend/src/@aurora/modules/report-viewer/report-filter-form.component.ts`, which has no
  initial-value input today) and the initial execution of the report viewer.
- A dashboard-level global filter, cross-filtering between widgets, drill-down beyond the catalog
  link, role-shared dashboards, and a guided report builder (the report engine is prepared to be
  extended with one in a later, planned phase).
- Fixed (absolute) date ranges on the dashboard: for fixed dates the user goes to the report.
- Any sort chosen by the widget: row order is the report author's responsibility (the report's
  default sort applies).

## Capabilities

### New Capabilities

- `report-widgets`: the three report-driven dashboard widgets (Value, Series, Table), their
  versioned config and editor, report and column pickers, relative-period resolution, the
  previous-period comparison, validation and visible failure states, and the link to the catalog.

### Modified Capabilities

- `dashboard-widget-framework`: the widget contract gains an optional per-instance config contract
  (version, validation, editor), and the mounted widget receives its instance configuration as
  inputs.
- `dashboard-composition`: layout items persist and return an opaque `config`; the catalog gains a
  configuration step for widgets that declare a contract; a "Reconfigure" action edits an
  instance's configuration.
- `report-viewer`: the catalog screen selects the report named by the `reportId` query parameter on
  load.

## Business rules affected

- mantiene BR-DASHBOARD-LAYOUT-001 — the save-my-layout owner guard is untouched; `config` rides
  inside the items it already replaces.
- mantiene BR-REPORT-003 — the too-large sentinel is surfaced by the widget as a visible error state.
- mantiene BR-REPORT-006 — the execution's selection check rejects a filter key the cube no longer
  declares; the widget shows that rejection as its generic error state.
- mantiene BR-REPORT-007 — AC#5 relies on it: execution by `reportId` rejects a report the account
  no longer sees; the widget shows it as a visible error.
- mantiene BR-REPORT-008 — a widget's runtime date filter replaces the stored filter with the same
  id, never removes others.

### Nuevas

- en `dashboard/layout` — El dashboard guarda y devuelve la config de un widget sin interpretarla
- BR-REPORT en `reporting/report` — Un widget de informe no muestra datos con una config inválida
- BR-REPORT en `reporting/report` — Un periodo relativo se resuelve en cada ejecución, en hora local

## Harness rules applicable

- HR-CODEGEN-001 COMPLY — `layout-item` is regenerated from its YAML with `--force` and every
  `.origin` is reconciled hunk by hunk; the generated-and-maintained save-my-layout handler and
  `dashboard-layout.graphql` are edited directly.
- HR-PERSISTENCE-001 COMPLY — save-my-layout computes no delta: items are deleted and re-created, so
  the jsonb `config` column is always written whole, never through `Obj.diff`.
- HR-ACL-001 COMPLY — the handler keeps typing items with `DashboardSaveMyLayoutItemInput` from
  `@api/graphql`; `config` is forwarded as-is, with no `as unknown as` cast.
- HR-FLOWS-001 COMPLY — no hand-written protocol flow is added; save-my-layout stays the existing
  `additionalApis` handler of the `layout` aggregate.
- HR-PORTS-001 COMPLY — the config contract added to `@aurora/modules/widget` is generic (`unknown`
  config, no reporting type); every report-specific type and call lives in the reporting frontend
  area, and the dashboard never imports reporting.
- HR-BARRELS-002 COMPLY — no `@bridges` module is touched.
- HR-BARRELS-004 COMPLY — the report widgets reach the reporting catalog fetchers through a
  sub-barrel added to the report-catalog data-access folder, never by deep path.

## Impact

- **YAML / codegen**: `blueprint/dashboard/layout-item.aurora.yaml` (new `config` field); regenerated
  backend `layout-item` module (field schema, Drizzle schema, DTOs, GraphQL type, create handler).
- **Database**: one Drizzle migration adding a nullable `config` jsonb column to the layout-item
  table; no backfill.
- **Backend**: `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts`
  and `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql`; regenerated
  `backend/src/@api/graphql.ts`. No new endpoint, no permission change.
- **Frontend framework**: `frontend/src/@aurora/modules/widget/aurora-widget-def.ts` (config
  contract).
- **Frontend dashboard**: `frontend/src/app/domains/admin/apps/dashboard/` (page inputs merge, save
  payload, catalog dialog configuration step, reconfigure action, layout types and documents).
- **Frontend reporting**: new `frontend/src/app/domains/admin/apps/reporting/widgets/` (three
  widgets, editor, relative-period resolver, config validation), a data-access sub-barrel for the
  catalog fetchers (the execute fetcher's report parameter narrowed to its `id`), `report-catalog.component.ts` (`?reportId=` preselection), and
  `frontend/src/app/aurora-widget.providers.ts` (registration).
- **i18n**: `dashboard` and `reporting` Transloco scopes (en, es).
- **Docs / harness**: `frontend/.claude/skills/catalyst-widget-creator/SKILL.md` and the skill
  registry.
- **Dependencies**: none added.
