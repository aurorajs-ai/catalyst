---
name: catalyst-widget-creator
description: >
  Guides authoring and publishing a dashboard widget in Aurora Catalyst: picking the right path
  (declarative archetype vs bespoke component), declaring the data source, registering via
  provideWidget, wiring icons and i18n, enabling server-side aggregations when needed, and
  declaring a per-instance configuration contract when the widget needs one. Trigger: any mention
  of "add a widget", "dashboard widget", "defineStatWidget", "defineChartWidget",
  "defineTableWidget", "AURORA_WIDGET", "provideWidget", "widget catalog", "widget archetype",
  "WidgetDataSource", "AuroraWidgetConfigContract", "widget config contract", "per-instance widget
  config", or "widget reconfigure". Also trigger when the user asks how to display a KPI, a chart,
  or a top-N table on the dashboard, or how to let a placed widget instance be configured/edited.
  Does NOT apply to: consuming / querying / filtering already-registered widgets; styling the
  dashboard grid or tile chrome, spacing, or visual density — that is `layout-design-system`;
  generic Angular component composition unrelated to the widget catalog.
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- Publishing a new widget in any bounded context
- Migrating a bespoke widget component to an archetype factory
- Enabling a server-side aggregation operation to feed a widget data source
- Deciding whether a new widget shape needs a new archetype

## The Two-Path Decision Gate

Start here every time. The path decides everything that follows.

```
Does the widget fit one of the three archetypes?
│
├── Stat   — one headline scalar value (+ optional delta + optional sparkline)
├── Chart  — a series rendered as area / bar / line / pie (ECharts)
└── Table  — a read-only top-N preview of rows (no sort / filter / pagination inside the tile)
│
YES → DECLARATIVE path  (no new component, factory call only)
NO  → BESPOKE path      (new *.widget.ts component, register manually)
```

When in doubt, prefer an archetype. If a recurring bespoke shape appears 2-3 times across BCs, that
is the signal to graduate it into a new archetype in `@aurora/modules/widget/archetypes/`.

---

## Declarative Path (archetype)

### 1. Choose the factory

All three factories live in `@aurora` and accept the same shared fields (`id`, `translation`,
`iconUrl`, `description?`, `permission?`, `category?`, `span?`, `link?`) plus archetype-specific
fields:

| Factory             | Archetype-specific required fields                                                            | Optional fields                                                                              |
| ------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `defineStatWidget`  | `source: WidgetDataSource<number>`                                                            | `format` (`'number'`\|`'compact'`\|`'currency'`\|`'percent'`), `delta`, `sparkline`, `label` |
| `defineChartWidget` | `chartType` (`'area'`\|`'bar'`\|`'line'`\|`'pie'`), `source: WidgetDataSource<ChartSeries[]>` | `xAxisData`, `options` (ECharts merge)                                                       |
| `defineTableWidget` | `source: WidgetDataSource<Record<string, unknown>[]>`, `columns: TableColumnDef[]`            | `maxRows` (default 10)                                                                       |

### 2. Declare the data source

The `WidgetDataSource<T>` discriminated union is the BC's side of the port — the archetype never
imports BC code; the BC supplies the operation.

**GraphQL kind (primary — preferred because it is auditable):**

```typescript
source: {
  kind: 'graphql',
  document: MyAggregateDocument,          // compiled DocumentNode
  variables: { query: { offset: 0, limit: 0 } },
  map: (raw) => (raw as { pagination: { total: number } }).pagination.total,
  fetchPolicy: 'network-only',            // omit to use the project default 'no-cache'
},
```

**Observable kind (escape hatch — for non-GraphQL or composed sources):**

```typescript
source: {
  kind: 'observable',
  connect: () => myService.stream$,
},
```

The runner (`runWidgetDataSource`) normalizes both kinds into `{ loading, value, error }` signals;
archetypes render them uniformly. You never call the runner directly — the archetype does it.

### 3. Volumetry gate

Data sources must aggregate server-side and return scalars or small bounded series. The rule is
structural: each archetype's source type (`number`, `ChartSeries[]`, `Record<string, unknown>[]`)
already makes unbounded fetches awkward — lean on that shape constraint.

- Stat: use `paginate(limit:0) → total` for a count (0 rows shipped, just the total). This is the
  cheapest count available without enabling an explicit `count` operation.
- Chart: group-by client-side is acceptable only for bounded-size admin entities (e.g., accounts,
  clients). For large entities, enable a server-side aggregation instead.
- Table: always limit to exactly the preview count (`limit: maxRows`). Never omit `limit`.
- Mind refresh × N widgets: each refresh triggers N data-source fetches. Keep widget counts per
  dashboard sane and ensure the aggregated columns are indexed on the server.

### 4. Register the widget

In the BC's `<bc>/widgets/<bc>.widgets.ts` file, export a `provideWidget(...)` array:

```typescript
export const myBcWidgetProviders = [
  provideWidget(defineStatWidget({ ... })),
  provideWidget(defineChartWidget({ ... })),
];
```

Then add this array to `src/app/aurora-widget.providers.ts` — the ONLY place where all BC widget
arrays are spread together:

```typescript
// aurora-widget.providers.ts
import { myBcWidgetProviders } from './domains/.../my-bc/widgets/my-bc.widgets';

export const auroraWidgetProviders: EnvironmentProviders[] = [
  ...existingProviders,
  ...myBcWidgetProviders,
];
```

Never edit `aurora.provider.ts` directly for individual widget registrations. The composition root
(`aurora-widget.providers.ts`) is the single fan-in for all BCs.

### 5. Icons — CDN only

Widget icons are rendered via `<img src="...">` by the tile chrome. Because `<img>` SVGs cannot
inherit `currentColor`, you must supply the color explicitly via a query parameter. Use Iconify:

```
https://api.iconify.design/<set>/<icon>.svg?color=%23RRGGBB
```

Example: `https://api.iconify.design/lucide/users.svg?color=%236366f1`

To find an icon URL: use the `thesvg` MCP (`get_icon_url`) or browse `https://iconify.design`.

Never use `@ng-icons` imports or `provideIcons` for widget icons. Importing an icon symbol for a
widget drags it into the bundle and duplicates it; the CDN path keeps widgets zero-JS.

### 6. i18n — keys live in the `dashboard` scope

Widget `translation` and `description` keys are resolved in the `dashboard` scope, not the BC's own
scope. The convention is:

```
dashboard.widgets.<bc>.<WidgetName>               ← title key (translation field)
dashboard.widgets.<bc>.<WidgetName>Description    ← subtitle key (description field)
```

Example (IAM):

```json
// frontend/public/i18n/dashboard/en.json
{
  "widgets": {
    "iam": {
      "ActiveAccountsStat": "Active Accounts",
      "ActiveAccountsStatDescription": "Total active accounts in the system"
    }
  }
}
```

This is a common gotcha: using the BC scope (e.g., `iam.account.xxx`) for widget keys will silently
fall back to the raw key string because the catalog loads the `dashboard` scope.

### 7. Permissions

```typescript
permission: 'bc.entity.operation'; // single string
permission: ['bc.entity.get', 'feature.x']; // array — require ALL
```

Permission is a **client-side visibility filter only**. The server `@Auth` is the security boundary.
By convention, mirror the `@Auth` permission(s) of the operation(s) the data source consumes — this
ensures the widget is visible exactly to sessions that can read its data.

Omit `permission` only for widgets that any authenticated user may see.

### 8. Optional drill-down link

Any archetype accepts `link?: { route: string; label?: string }`. When present the tile renders a
navigation affordance. The Table archetype relies on it (preview → full list):

```typescript
link: { route: '/o-auth/access-token', label: 'See all access tokens' },
```

---

## Bespoke Path

Use when the required shape (interactive chart, multi-query composite, custom layout) does not fit
any archetype.

1. Create `<bc>/widgets/<widget-name>.widget.ts` — a standalone Angular component.
2. Declare `input()` signals for any config the widget needs.
3. Run your own data access (via `@aurora/modules/graphql` composables or `runWidgetDataSource`).
4. Implement the `RefreshableWidget` interface so the tile's refresh control works:
   ```typescript
   implements RefreshableWidget {
     refresh(): void { /* re-trigger your data source */ }
   }
   ```
5. Register manually with `provideWidget`:
   ```typescript
   provideWidget({
     id: 'bc.widget.id',
     translation: 'dashboard.widgets.bc.WidgetName',
     iconUrl: 'https://api.iconify.design/...',
     category: WIDGET_CATEGORY.SYSTEM,
     span: { minCols: 2, maxCols: 6, minRows: 2, maxRows: 4, defaultCols: 3, defaultRows: 3 },
     component: () => import('./my-widget.widget').then((m) => m.MyWidgetComponent),
   });
   ```

The `component` field is always a dynamic `import()` thunk — never a static import. This keeps the
widget out of the eager bundle.

**Graduation rule**: if a bespoke shape appears in 2-3 different BCs, extract it into a new
archetype in `@aurora/modules/widget/archetypes/` (following the Stat/Chart/Table pattern:
component + factory + typed config interface).

---

## Per-Instance Configuration Contract (design D3)

Some widgets need PER-PLACED-INSTANCE settings — which report, which columns, which period — not
just the fixed, definition-level fields above (`id`, `permission`, `span`, …). Declare this by
adding an optional `config: AuroraWidgetConfigContract` to the `provideWidget(...)` call (see
`@aurora/modules/widget/aurora-widget-def.ts`). Absent `config` → the widget behaves exactly as
described so far: no configuration step, and the mounted component receives only `inputs`.

A contract has three parts:

```typescript
config: {
  version: 1,
  validateConfig: validateMyWidgetConfig,
  editor: () => import('./my-widget-editor.component').then((m) => m.MyWidgetEditorComponent),
},
```

**1. `version`** — a plain integer, owned by the widget. Bump it whenever the configuration shape
changes incompatibly. There is no migration path between versions: `validateConfig` rejects any
stored configuration whose `version` does not match, and every existing placed instance simply
becomes "configuration out of date" until a person reconfigures it. Do not write a migrator — that
is YAGNI until an incident says otherwise.

**2. `validateConfig(config, context?)`** — one function, TWO phases, both reachable through the
SAME function so the editor and the mounted widget can never disagree on what is valid:

- **Structural** (`context` absent or without the fields the semantic phase needs): shape only —
  version, required fields, types. Runs BEFORE the widget executes anything; a structural failure
  blocks execution entirely and renders the visible "out of date" state (see part 3).
- **Semantic** (`context` present, populated with whatever the widget owns — e.g. the executed
  result's columns): checked AFTER execution, against the real result. A semantic failure ALSO
  renders "out of date", but only once the widget already knows the shape it got back.

`context` is `unknown` to the framework — it never builds it and never inspects it. See
`frontend/src/app/domains/admin/apps/reporting/widgets/report-widget-config.validators.ts` for a
worked three-phase example (structural, columns-after-execution, and an editor-only third phase
that checks filter keys against catalog-supplied descriptors).

**3. `editor`** — a lazy factory (`() => Promise<Type<unknown>>`), same lazy-bundle discipline as
`component`. The resolved component MUST declare a `config` input (the instance's current value,
`null` when adding a new instance) and two outputs: `confirmed` (emits the new configuration) and
`cancelled`. The widget catalog dialog mounts it dynamically via `ViewContainerRef.createComponent`
— see `configHost`/`mountEditor` in
`frontend/src/app/domains/admin/apps/dashboard/features/widget-catalog-dialog.component.ts`. The
editor is the natural place to read the catalog / run a probe execution — the mounted widget itself
never does; it only executes with the stored configuration.

**The mounted widget's inputs.** Declaring `config` makes the dashboard pass two EXTRA inputs to
the mounted component — `config: input<unknown>(null)` (this instance's stored value) and
`reconfigure: input<(() => void) | undefined>(undefined)` (a callback that asks the host to reopen
the editor for this instance) — on top of `def.inputs`. A widget with no `config` contract receives
neither; see `inputsFor(itemId)` in
`frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.ts`.

**The visible "out of date" state.** When `validateConfig` rejects the stored value (structurally,
or after execution), render a dedicated state — never silently fall back to stale data — with a
"Reconfigure" action that calls `this.reconfigure()?.()`. See the `'out-of-date'` case and
`onReconfigure()` in
`frontend/src/app/domains/admin/apps/reporting/widgets/value-report-widget.component.ts`.

**The dashboard never reads it.** The host stores each instance's `config` opaquely (an
`unknown` passed straight through to Apollo and back) — it never parses, validates, or migrates it;
only the owning widget's `validateConfig` and the widget itself ever interpret the value.

**Worked example.** The reporting Value/Series/Table widgets in
`frontend/src/app/domains/admin/apps/reporting/widgets/` show the complete pattern end to end:
shared version constant and validators (`report-widget-config.validators.ts`), a shared editor
component parameterized by widget kind (`report-widget-config-editor.component.ts`) behind three
thin per-widget wrappers (`value-report-widget-editor.component.ts` and its Series/Table
siblings), and the registration wiring it all together (`reporting.widgets.ts`).

---

## Enabling a Server-Side Aggregation Operation

Some operations (`count`, `sum`, `max`, `min`) are excluded by default. To enable one:

1. Open `blueprint/<bc>/<aggregate>.module.yaml` and remove the operation from `excludedOperations`.
2. Run `catalyst generate` (read the `catalyst-cli` skill first — generated files may drift from the
   template if the backend has unregenerated changes).
3. Add `@Auth` gating to the generated resolver method.
4. Mirror that permission string in the widget's `permission` field.

Treat each enablement as its own reviewed step: running `catalyst generate` over a drifted backend
can regenerate far more than intended. When in doubt, check what would regenerate before committing.
The `paginate(limit:0) → total` pattern is a safe alternative that avoids enabling `count` entirely
(0 rows shipped, just the total from the pagination metadata).

---

## Lazy / Bundle Hygiene

Archetype components (and ECharts) are kept out of the eager `@aurora` barrel. The factory files use
`import type` for the component class and reference it only inside a dynamic `import()` thunk:

```typescript
component: () => import('./stat-widget.component').then((m) => m.StatWidgetComponent),
```

This means: importing a factory (`defineStatWidget`) never drags the component or ECharts into the
initial bundle. Respect this pattern in bespoke widgets too — always lazy.

---

## Worked Examples

Study these before writing a new widget — they show all the patterns above in production code:

- **IAM widgets** (Stat + Chart): `frontend/src/app/domains/admin/apps/iam/widgets/iam.widgets.ts`
- **OAuth widgets** (Stat + Chart + Table + drill-down link):
  `frontend/src/app/domains/admin/apps/o-auth/widgets/o-auth.widgets.ts`
- **Reporting widgets** (bespoke, WITH a per-instance config contract):
  `frontend/src/app/domains/admin/apps/reporting/widgets/`
- **Composition root**: `frontend/src/app/aurora-widget.providers.ts`

---

## Commands

```bash
# Type-check after adding a widget definition
pnpm --filter aurora-front build

# Run the frontend test suite
pnpm --filter aurora-front test

# Find all existing widget registrations
grep -r "provideWidget" frontend/src/app --include="*.ts"

# Find all i18n dashboard scope files
ls frontend/public/i18n/dashboard/
```
