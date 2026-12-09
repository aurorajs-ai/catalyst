## Context

See proposal.md (Why). The constraints that shape the approach:

- `dashboard/layout-item` is a CLI-generated, backend-only module
  (`blueprint/dashboard/.locks/back/layout-item.lock.json`) with no public transport of its own: it is
  read through `dashboardMyLayoutLayout` (`relations: { items: true }`, so every column of the item
  is returned) and written only by the batch-replace handler
  `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts`,
  which deletes the layout's items and re-creates them through `DashboardCreateLayoutItemHandler`.
  The save input types `DashboardSaveMyLayoutInput` / `DashboardSaveMyLayoutItemInput` live in the
  hand-maintained `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql`, not in the
  generated layout-item schema.
- The frontend page `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.ts`
  keeps a `widgetIdByItemId` map and resolves inputs with `inputsFor(itemId)`, which today returns
  only the definition-level `AuroraWidgetDef.inputs`. `buildSavePayload`/`toSaveItem`
  (`dashboard.orchestration.ts`) send `widgetId` + geometry, never the item id.
  `WidgetCatalogDialogComponent` (`widget-catalog-dialog.component.ts`) emits a
  `DashboardLayoutItem` straight from the card click.
- The archetype factories (`defineStatWidget`/`defineChartWidget`/`defineTableWidget`) bind their
  data source at definition time, so they cannot serve a source that depends on per-instance
  configuration. Report widgets therefore take the bespoke path of `catalyst-widget-creator`.
- The report catalog query (`queryReportCatalog`, `report-catalog/data-access/report-catalog.fetcher.ts`)
  returns `filterDescriptors` but no columns (`report-catalog.mappers.ts` sets `columns: []`):
  column metadata (`ReportColumnMeta`, `role: 'dimension' | 'measure'`) only exists in an execution
  result (`makeExecuteReportFn`, `execute-report.fetcher.ts`). Rows are positional (`unknown[][]`).
- `reportDateRange` (`frontend/src/@aurora/modules/report-viewer/report-date-range.ts`) already
  fixes the convention the relative periods must follow: instants built with the browser's local
  `Date` constructor, half-open `[from, to)`, consumed by the backend `within` operator.

## Goals / Non-Goals

**Goals:**

- One generic, opaque transport for per-instance configuration (YAML → DB → GraphQL → page →
  widget), with zero knowledge of reporting in `dashboard` or in `@aurora/modules/widget`.
- The configuration contract (version, validation, editor) co-located with the widget that owns
  it, shared by the editor and the widget so both apply the same rules.
- A single pure resolver for relative periods, unit-tested at the calendar edges.

**Non-Goals:**

- Migrating configurations between contract versions: an older version is shown as out of date and
  reconfigured by the user.
- Caching catalog or execution results across widgets.
- A server-side validation, size cap or schema for `config` (decision 3 of the owner; see Risks).

## Decisions

### D1 — `config` is a nullable jsonb on `layout-item`, stored opaquely (schema-first)

Add `config` (`type: jsonb`, `nullable: true`) to `blueprint/dashboard/layout-item.aurora.yaml`, then
regenerate the backend module with `catalyst generate back module --name=dashboard/layout-item
--force` and reconcile every `.origin` hunk by hunk (HR-CODEGEN-001); the three BC-scope files
(seed, navigation, icons) are reverted unless they belong to this change. The Drizzle migration is
produced with `pnpm db:generate --name add-dashboard-layout-item-config` and checked with
`pnpm db:check`.

The field `description` must say what `config` is and is not: an opaque, widget-owned,
per-instance value; the dashboard never reads, validates or migrates it; ids inside it (for example
a report id) are soft references that the owning widget resolves at render time, exactly like
`widgetId`, and a dangling reference surfaces as that widget's visible error state. This is the
justification the `catalyst-schema` jsonb rule requires: the dashboard stores no foreign aggregate
id of its own — whatever the widget puts inside is outside the dashboard's model, so a pivot would
be the wrong tool (it would make the dashboard know about reports).

*Alternative rejected:* a typed column per widget kind (`reportId`, `mapping`…) — couples the
dashboard to reporting and needs a migration per new configurable widget.

### D2 — Save and read carry `config`; the backend does not validate it

- `DashboardSaveMyLayoutItemInput` gains `config: JSON` (optional). The handler forwards
  `item.config ?? null` to `DashboardCreateLayoutItemHandler.main`. No shape, size or content check
  is added (owner decision; the item-count and geometry guards stay as they are).
- `dashboardMyLayoutLayout` needs no code change: the regenerated `DashboardLayoutItem` type exposes
  `config` and the handler already loads full item rows.
- Persistence stays delete + create, so the jsonb column is always written whole — HR-PERSISTENCE-001
  holds with no `Obj.diff*` involved. The owner guard `assertXorOwner` (BR-DASHBOARD-LAYOUT-001) is
  untouched.
- Security: execution enforces catalog visibility and cube permissions server side
  (BR-REPORT-007), so a forged `config` can at most break its owner's own tile. No endpoint,
  permission, guard or auth wiring changes, so the security-review gate does not apply to this
  change.

### D3 — Config contract on `AuroraWidgetDef`, generic over `unknown`

`frontend/src/@aurora/modules/widget/aurora-widget-def.ts` gains an optional `config` member:

- `version: number` — the current contract version.
- `validateConfig(config: unknown, context?: unknown): WidgetConfigValidation` — returns a
  discriminated result (valid, or invalid with reasons). The second argument is the
  owner-supplied semantic context (for report widgets: the report's filter descriptors and result
  columns); the framework never builds it.
- `editor: () => Promise<Type<unknown>>` — lazy, like `component`, so no editor enters the eager
  bundle.

The contract types carry no reporting type, which keeps `@aurora` free of app coupling
(HR-PORTS-001). The registry (`AURORA_WIDGET`/`provideWidget`) is unchanged: it already publishes
whole definitions, so it becomes the catalog of contracts for free.

*Alternative rejected:* a JSON Schema per widget plus ajv/zod — adds a dependency the frontend does
not have and duplicates what a typed function already expresses.

### D4 — Editor and reconfigure protocol

An editor component declares an input `config` (the initial value, `null` when adding) and two
outputs, `confirmed` (the new configuration) and `cancelled`. The host mounts it programmatically
(`ViewContainerRef.createComponent`) so it can bind those outputs; `NgComponentOutlet` cannot.

- **Add:** `WidgetCatalogDialogComponent.selectWidget` adds the item directly when the definition
  has no `config` contract (current behavior); otherwise it switches the dialog to a configuration
  step hosting the editor, and emits the item with the confirmed configuration. Cancel returns to
  the list and emits nothing.
- **Reconfigure:** the page keeps a `configByItemId` map beside `widgetIdByItemId`. In edit mode
  each tile whose widget declares a contract shows a "Reconfigure" action that opens the same
  configuration step preloaded with the instance configuration; confirming replaces the map entry,
  which changes `inputsFor(itemId)` and remounts the widget. Persistence stays the explicit "Save
  layout" (`buildSavePayload` reads the map), so reconfiguring is a layout change like any other.
- **Out-of-date request:** `inputsFor` also passes a `reconfigure` callback input. When the widget
  calls it, the page enters edit mode (only if `canEditByWidth()`) and opens the step for that item.
  Below desktop width the widget still shows its out-of-date message; the action is simply not
  available, consistent with the read-only dashboard at that width.

*Alternative rejected:* persisting a reconfiguration immediately outside edit mode — it would also
persist any unsaved geometry and create a second save path.

### D5 — `inputsFor` merges definition inputs, instance config and the callback

`inputsFor(itemId)` returns `{ ...def.inputs, config, reconfigure }` for a widget with a contract
and exactly `def.inputs` otherwise, so every existing widget keeps its current inputs (Angular
reports an input the mounted component does not declare, which is why the merge is gated by the
contract). `config` is passed unchanged; the page never inspects it.

### D6 — Report widgets live in the reporting area as bespoke components

New folder `frontend/src/app/domains/admin/apps/reporting/widgets/` following the existing
`<bc>/widgets/<bc>.widgets.ts` convention (`iam.widgets.ts`, `o-auth.widgets.ts`):

- `reporting.widgets.ts` — `reportingWidgetProviders` with three `provideWidget({...})` entries
  (`reporting.report-value`, `reporting.report-series`, `reporting.report-table`), each with
  `permission: 'reporting.report.get'`, its `WIDGET_CATEGORY`, a lazy `component`, and its `config`
  contract. Spread into `frontend/src/app/aurora-widget.providers.ts`.
- One component per widget, one shared editor component parameterized by the widget kind (report
  picker, period pickers, mapping step), and pure modules for the config types, the validators and
  the relative-period resolver.
- The Series widget renders through the existing `AuroraChart` facade
  (`frontend/src/@aurora/components/chart`); the Table widget reuses `buildReportColumns`
  (`@aurora`) and the `DataTable` component the report viewer uses, filtered to the chosen columns
  and sliced to N rows; the Value widget is a small bespoke template.
- Each widget implements `RefreshableWidget`.
- The reporting catalog fetchers are reached through a new sub-barrel
  `report-catalog/data-access/index.ts` exporting `queryReportCatalog` and `makeExecuteReportFn`
  (HR-BARRELS-004, case 4); the catalog component keeps its relative imports.

*Alternative rejected:* new generic "configurable" archetypes in `@aurora/modules/widget/archetypes`
— there is one consumer (reporting); the `catalyst-widget-creator` graduation rule asks for 2-3
bespoke repetitions first.

### D7 — Configuration shape and validation, in two phases

```text
{ version: 1, reportId, filters: { [cubeFilterKey]: RelativePeriod }, mapping }
RelativePeriod = { mode: 'rolling', amount, unit } | { mode: 'calendar', unit, offset: 0 | -1 }
unit = 'day' | 'week' | 'month' | 'quarter' | 'year'
Value  mapping: { columns: string[] (≥1), rowIndex: integer ≥ 0 (default 0), compare: boolean }
Series mapping: { x: string, y: string[] (≥1), chartType: 'line' | 'bar' }
Table  mapping: { columns: string[] (≥1), limit: integer 1..50 }
```

`amount` is an integer ≥ 1. The widget never queries the catalog at render time. Checks happen
where each fact is born:

1. **Before executing (widget, structural only):** shape and `version === contract.version`. A
   failure prevents the execution.
2. **During execution (engine, already in place):** report visibility (not-found, BR-REPORT-007),
   cube permissions (forbidden), and the filter keys: `execute-report.service.ts` merges the
   runtime filters into the selection and runs `validateReportSelection` on the MERGED selection,
   which rejects a filter id the cube no longer declares (`SelectionValidationError`,
   BR-REPORT-006). The widget shows that rejection as the generic error state (see D9).
3. **After executing, before rendering (widget):** every mapped column is in the result `columns`
   with the role the visualization requires (Series X dimension, Y measures).

Phases 1 and 3 are one validation function per widget, the one the contract publishes. The editor
is the only place that reads the catalog: the picker and the `filterDescriptors` come from
`queryReportCatalog()`, and it validates the draft (including filter keys against the descriptors)
with the columns of a probe execution, so the user cannot confirm what the widget would reject.

*Alternative rejected:* looking the report up in the catalog on every render to pre-check
visibility and filter keys — a safety net over failures the execution already reports visibly,
at the cost of one extra query per tile.

### D8 — Relative periods: one pure resolver

`resolveRelativePeriod(period, now: Date): { from: string; to: string }` and
`previousPeriod(period): RelativePeriod`-style shifting live in the reporting widgets folder, with
no Angular imports. Local-time arithmetic uses `new Date(y, m, d)` like `reportDateRange` (so DST
and month lengths are handled by the platform); a week starts on Monday; quarters start in
January, April, July and October. The rolling comparison shifts the window back by the same
calendar amount (`[from − N units, from)`); the calendar comparison decrements `offset`. Filters
are sent as `{ id: key, operator: 'within', value: { from, to } }`.

*Alternative rejected:* adding the resolver to `@aurora/modules/report-viewer` beside
`reportDateRange` — its only other consumer would be the deferred item 4b; it moves there if and
when that item is built.

### D9 — Execution, errors and the catalog link

- Each widget execution goes through `makeExecuteReportFn` with the resolved filters, no sort and
  no pagination. A client-mode report returns its full result (BR-REPORT-003), which the widget
  then slices locally (`rowIndex`, `limit`). A server-mode report would return only its own
  default first page instead — no server-mode cube exists today, so this is unexercised; revisit
  once one is declared.
- The widget calls the fetcher with the stored `reportId` only. `makeExecuteReportFn` and
  `buildExecuteReportPayload` read nothing but `report.id`, so their parameter narrows to
  `Pick<ReportDefinition, 'id'>` (the catalog component keeps passing a full definition) — no
  cast, no catalog lookup to build a definition.
- Errors are classified into visible states: not-found → "report unavailable"; forbidden →
  "not allowed"; `isTooLargeResult` → "result too large"; any other rejection, including a
  selection-validation error, → the generic error state. None of them falls back to other data.
  "Configuration out of date" is reserved for the widget's own checks (structural before
  executing, columns after).
- *Alternatives rejected for the selection-validation error.* `SelectionValidationError` (and the
  operator/value checks, which throw a plain `Error`) extend `Error`, so on the wire they are an
  untyped internal error, unlike the typed not-found and forbidden. (a) A reporting-backend change
  turning it into a typed `BadRequestException` so the widget could show "configuration out of
  date": YAGNI — no incident behind it; a cube dropping a declared filter under a placed widget is
  a rare, developer-side change, and the generic error state already makes it visible. (b)
  Matching the error message text in the frontend: fragile, it breaks silently when the message
  changes.
- The link is rendered by the widget content itself (`routerLink` to `/reporting` with
  `queryParams: { reportId }`), because `AuroraWidgetDef.link` is definition-level and cannot carry
  a per-instance id. `ReportCatalogComponent` reads `reportId` from `ActivatedRoute` and, once
  `allReports()` has loaded, calls its existing `selectReport(report)` for the matching id.

### D10 — Test strategy

TDD, red → green → refactor, failing test first for every hand-written unit:

- Backend (Vitest): `dashboard-save-my-layout-layout.handler.spec.ts` asserts `config` is forwarded
  to the create handler as sent, and `null` when absent. Runner:
  `pnpm --filter aurora-back test -- src/@app/dashboard/`. Generated files are not tested.
- Frontend (Angular test runner, scoped): run from `frontend/` with
  `npx ng test --include=<glob> --watch=false`. Pure specs for the relative-period resolver
  (rolling/calendar per unit, Monday weeks, month/quarter/year boundaries, DST day), the
  validators (each rejection path, version mismatch), the orchestration helpers (`buildSavePayload`
  carries `config`) and `inputsFor` merge; component specs for the catalog configuration step,
  the reconfigure flow, each widget's states (data, out of date, unavailable, forbidden, too large,
  empty value, delta) with the fetchers mocked, and the catalog `?reportId=` preselection.
- Every new test must fail when the logic it covers is broken (no assertion on a mock's own
  return).

## Risks / Trade-offs

- [Unbounded `config` size on save] → accepted per the owner's decision: the item-count cap already
  bounds the batch, and the payload is scoped to the caller's own layout. Revisit only on an
  incident.
- [Calendar offset 0 compared with the complete previous period gives a systematically lower
  "to date" vs "full period" delta] → accepted: it is the owner's rule for the comparison.
- [The report author changes the default sort and a Value widget's row index points at another
  row] → by design: row order is the report author's responsibility, no safety net.
- [Probe execution in the editor costs one report run] → only while configuring.

## Migration Plan

1. Deploy backend with the Drizzle migration (adds a nullable column, no backfill; applied at boot
   by `DrizzleMigrationsRunner`). Existing items read back `config = null`.
2. Deploy the frontend. The field is optional, so an old client still saves; its wholesale replace
   writes `config = null`, which only matters once configured widgets exist (deploy both together).
3. Rollback: revert the frontend first, then the backend; the column can stay (nullable, ignored)
   or be dropped by a follow-up migration.
