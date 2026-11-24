## Context

The frontend `dashboard` bounded context is a 3-file placeholder (a heading, no
data-access, no navigation). This change builds a composable, per-user dashboard
where bounded contexts *declare* widgets and the user *assembles* a layout.

The governing constraint is the **direction of dependencies**. A BC that publishes
a widget must not import the dashboard BC — that is a forbidden cross-BC coupling.
Every BC may, however, depend on `@aurora` (the platform layer). Therefore the
widget *contract* lives in `@aurora`, and the dashboard BC merely *consumes* the
declarations collected by the registry. This yields the target property: an
installation **without** the dashboard BC still compiles (widgets are declared,
never rendered); installing the dashboard BC "turns on" what was already declared.

Two spikes are runnable and validated: `/tmp/spike-gridster2` (angular-gridster2 on
Angular 22 zoneless) and `/tmp/spike-echarts` (echarts/core direct, lazy, ~186KB
gzip tree-shaken). The precedents this design calques are concrete files in the
repo, cited inline in the Decisions below.

## Goals / Non-Goals

**Goals:**

- A BC-agnostic widget contract in `@aurora` that any BC can publish against.
- A registry that aggregates `<bc>.widgets.ts` by spread, mirroring the existing
  navigation registry, using `InjectionToken` + `multi: true` + `provideWidget(...)`.
- A grid facade over angular-gridster2 (12 fixed columns, infinite rows) and a tile
  chrome separated from widget content.
- A chart facade over echarts/core direct (lifecycle/dispose/resize/theming).
- Per-user layout persistence in the `dashboard` BC, with `accountId` resolved from
  the JWT principal exactly like `HubAppPreference`.
- 2–3 reference widgets proving the contract end-to-end.

**Non-Goals:**

- Templates-by-role logic and copy-on-write — only the nullable `roleId` column is
  added; no template resolution, no clone-on-edit.
- Multi-dashboard-per-user UX (the model admits N; the UX ships 1).
- Any `@bridges` iam read path — the account comes from the JWT principal only.
- A `catalyst-cli` generator change to scaffold `<bc>.widgets.ts` (separate change
  if warranted).
- A `RefreshableWidget` declarative flag — capability is detected by interface.

## Decisions

### D1 — Widget contract shape (`DashboardWidgetDef`)

The contract is a flat interface in `@aurora`, calquing the `NavItem` field
conventions (`translation`, `icon`, optional `permission`) so gating is identical:

```typescript
// frontend/src/@aurora/modules/dashboard/shared/dashboard-widget-def.ts
export interface DashboardWidgetSpan {
  minCols: number;
  maxCols: number;
  minRows: number;
  maxRows: number;
  defaultCols: number;
  defaultRows: number;
}

export interface DashboardWidgetDef {
  /** Namespaced, globally unique. e.g. 'hub.launcher'. The BC owns its namespace. */
  id: string;
  /** i18n key, resolved by Transloco. Same convention as NavItem.translation. */
  translation: string;
  /** lucide icon name, e.g. 'lucideChartBar'. Provided via the BC icons spread. */
  icon: string;
  /** Optional permission gate. Absent → always visible (NavItem-compatible). */
  permission?: string;
  /** Lazy component factory — the widget's CONTENT (not the chrome). */
  component: () => Promise<Type<unknown>>;
  /** Cell span constraints, enforced by the grid facade. */
  span: DashboardWidgetSpan;
}
```

Rationale: a flat interface (per the `typescript` skill) with a nested
`DashboardWidgetSpan` reference rather than inline. `component` is a lazy thunk so a
declaring BC never eager-loads widget code; the dashboard resolves it only when the
widget is placed. **Alternative considered:** an abstract base class widgets extend
— rejected because it forces inheritance and couples widgets to an `@aurora` base,
whereas the contract should be structural.

### D2 — `RefreshableWidget` by interface, not flag

```typescript
export interface RefreshableWidget {
  refresh(): void;
}

export function isRefreshable(value: unknown): value is RefreshableWidget {
  return typeof value === 'object' && value !== null
    && typeof (value as RefreshableWidget).refresh === 'function';
}
```

The tile chrome shows its refresh button (in normal/use mode) iff the *instantiated
component* satisfies `isRefreshable`. Detection happens against the live component
instance (via the dynamic component ref), never against a declaration field.
Rationale: a declared `refreshable: true` flag drifts from reality the moment a
widget's body changes; an interface check cannot lie. This is the same anti-drift
reasoning the project applies to `RefreshableWidget`-style capabilities.

### D3 — Registry: `provideWidget` + `WIDGET` multi-token

Modeled EXACTLY on
`frontend/src/@aurora/modules/authentication/shared/authenticated-initializer.ts`:

```typescript
// frontend/src/@aurora/modules/dashboard/shared/widget-registry.ts
export const DASHBOARD_WIDGET = new InjectionToken<ReadonlyArray<DashboardWidgetDef>>(
  'DASHBOARD_WIDGET',
);

export function provideWidget(...widgets: DashboardWidgetDef[]): EnvironmentProviders {
  return makeEnvironmentProviders(
    widgets.map((widget) => ({ provide: DASHBOARD_WIDGET, useValue: widget, multi: true })),
  );
}
```

Each BC exports a `<bc>.widgets.ts` returning `DashboardWidgetDef[]`; the app wiring
spreads them just as `nav-main.ts` spreads `...hubIcons, ...iamIcons`. The dashboard
page injects `DASHBOARD_WIDGET` (the flat multi-collected array) and filters by
`permission` against the current account's `dPermissions`, exactly as the navigation
filter does. **Alternative considered:** a runtime `WidgetRegistryService.register()`
called in `APP_INITIALIZER` — rejected because `multi: true` providers are the
established idiom (auth initializer, validation messages) and need no imperative
registration step.

### D4 — Grid facade over angular-gridster2

A single facade component `<au-dashboard-grid>` wraps `<gridster>` so the rest of the
app never imports gridster directly (HR-BARRELS-001 — consume via `@aurora` barrel).

- Geometry: `GridType.Fixed`-style with **12 fixed columns** and infinite rows
  (`gridType: 'scrollVertical'`); per-item `minItemCols/maxItemCols/minItemRows/
  maxItemRows` driven by each widget's `DashboardWidgetSpan`.
- The `<gridster>` host needs an explicit height (validated in the spike); the facade
  sets it.
- Gridster `itemChange`/`itemResize` callbacks emit `{ id, x, y, cols, rows }`, which
  map **1:1** to `DashboardLayoutItem` rows.
- Drag/resize handlers are bound to edit mode only (D6).

**Alternative considered:** CSS Grid + a hand-rolled drag/resize — rejected; the
spike confirmed gridster2 is zoneless-viable on Angular 22 and re-implementing
collision/resize is a maintenance sink. Install pinned with `--legacy-peer-deps` and
a `pnpm.overrides` entry, because gridster2's declared Angular peer range lags.

### D5 — Chart facade over echarts/core direct

`@aurora/components/chart` is a thin component that owns the echarts lifecycle. It
imports from `echarts/core` plus only the renderers/charts/components actually used
(tree-shaken), NOT the `echarts` umbrella, and NOT `ngx-echarts`.

- `init` in `afterNextRender` (zoneless-safe; DOM is present).
- `chart.dispose()` is MANDATORY in the destroy hook (echarts leaks the canvas
  otherwise).
- A `ResizeObserver(host)` calls `chart.resize()`; the first synchronous fire is
  skipped (it arrives before layout settles).
- Theming reads CSS custom properties (the Spartan/Tailwind tokens) at init and on
  re-init, so charts follow the app theme without a separate echarts theme object.

**Alternative considered:** ng2-charts/Chart.js (narrower chart catalog) and
ngx-echarts (a redundant Angular layer over echarts when our facade already IS that
layer). Both rejected — see proposal.

### D6 — Explicit edit mode

The dashboard page holds an `editMode = signal(false)` toggled by a button. Drag,
resize, the per-tile delete button, and the catalog "add" affordance are active only
when `editMode()` is true. In normal/use mode the grid is static and only the
refresh button (for refreshable widgets) is interactive. Rationale: implicit
always-on drag causes accidental layout churn; an explicit mode makes intent clear
and keeps the read path calm.

### D7 — Aggregates `DashboardLayout` + `DashboardLayoutItem`

Authored as `blueprint/dashboard/layout.aurora.yaml` (parent) and
`blueprint/dashboard/layout-item.aurora.yaml` (child), then `catalyst generate back
module`. Field ordering follows the mandatory convention (`id`, `rowId`, FKs,
domain fields, relationship navigation, `createdAt/updatedAt/deletedAt`), calquing
`production-order-header` / `production-order-position`.

**`DashboardLayout`** (one per user today):

| field       | type           | nullable | notes                                                                 |
| ----------- | -------------- | -------- | --------------------------------------------------------------------- |
| `id`        | id             | no       | PK                                                                     |
| `rowId`     | bigint         | no       | autoIncrement, unique                                                 |
| `accountId` | id             | **yes**  | → `iam/account`, `avoidConstraint: true` (cross-BC, no physical FK)    |
| `roleId`    | id             | **yes**  | → `iam/role`, `avoidConstraint: true`; reserved for templates (D8)     |
| `name`      | varchar(128)   | yes      | label, defaults to a localized "My dashboard"                         |
| `items`     | relationship   | yes      | one-to-many → `DashboardLayoutItem`, `grid-elements-manager` widget    |
| timestamps  | dateTime       | yes      | `createdAt`, `updatedAt`, `deletedAt`                                 |

**`DashboardLayoutItem`** (one row per placed widget):

| field        | type         | nullable | notes                                                       |
| ------------ | ------------ | -------- | ----------------------------------------------------------- |
| `id`         | id           | no       | PK                                                          |
| `rowId`      | bigint       | no       | autoIncrement, unique                                       |
| `layoutId`   | id           | no       | → `dashboard/layout` (many-to-one), `avoidConstraint: false` (same BC) |
| `widgetId`   | varchar(128) | no       | the namespaced `DashboardWidgetDef.id`, e.g. `'hub.launcher'` |
| `x`          | smallint     | no       | gridster column index                                       |
| `y`          | smallint     | no       | gridster row index                                          |
| `cols`       | smallint     | no       | width in cells                                              |
| `rows`       | smallint     | no       | height in cells                                             |
| `sort`       | smallint     | yes      | stable ordering tiebreaker                                  |
| timestamps   | dateTime     | yes      | `createdAt`, `updatedAt`, `deletedAt`                       |

`widgetId` is a string FK to a code-side declaration, NOT a DB relation — widgets
live in code, not in a table. An item whose `widgetId` no longer resolves to a
declared/visible widget is skipped at render time (forward-compatible with widget
removal). Index `dashboard_layout_item_layout_id` (well under 63 chars).

### D8 — `accountId` XOR `roleId` invariant (BR-DASHBOARD-LAYOUT)

Both FKs are nullable in the schema, but the domain invariant is **exactly one
present**: an account-owned layout (today) XOR a role-template layout (future). The
invariant is enforced in the persistence handler (a guard before save), declared as
`BR-DASHBOARD-LAYOUT`, and crystallized post-archive via `/business-rules:promote`.
The templates RESOLUTION logic (pick a role template, copy-on-write into a per-user
layout) is explicitly deferred; only the column + invariant ship now, so the model
does not need a migration when templates arrive.

### D9 — Per-user persistence wiring (no `@bridges`)

Following `hub-my-preferences-app.handler.ts`: two hand-written endpoints declared
via `additionalApis` on the layout YAML (calquing `hub/app/my-preferences`):

- `dashboard/layout/my-layout` (query) — resolves `accountId` from the JWT
  `@CurrentAccount()` principal and returns that account's layout + items.
- `dashboard/layout/save-my-layout` (mutation) — upserts the layout and replaces its
  items from the gridster callback payload, scoped to `@CurrentAccount().id`.

The account is read from the principal, never fetched from iam — so HR-BRIDGES-001 is
not triggered (no cross-BC read). The handlers consume the canonical `IamAccount`
type (HR-ACL-001 COMPLY, no double cast). The endpoints are `@Auth`-protected
(security surface → security-review task).

### Test strategy & runner

Hand-written, non-trivial code is TDD'd (red → green → refactor) per
`superpowers:test-driven-development`. Runners:

- Frontend (`@aurora` framework + dashboard BC custom): `pnpm --filter aurora-front test`.
- Backend (hand-written handlers, the XOR invariant guard): `pnpm --filter aurora-back test`.

CLI-generated files (`@aurora-catalyst-generated`) are NOT TDD'd over the output —
in Framework mode the relevant logic, if any, belongs in the `.eta` template. The
gridster/echarts facades are tested at the facade boundary (lifecycle: dispose
called on destroy, resize skips first fire, theming reads CSS vars); the XOR
invariant guard gets a dedicated unit test.

## Risks / Trade-offs

- **angular-gridster2 peer-range lag** → install with `--legacy-peer-deps` and pin a
  `pnpm.overrides` entry; the spike confirmed runtime viability on Angular 22
  zoneless, so the peer warning is cosmetic. Re-verify on the next Angular bump.
- **echarts bundle weight (~186KB gzip)** → the chart facade route is lazy and
  imports only the used echarts modules (tree-shaken); never the `echarts` umbrella.
- **`widgetId` is a code↔DB soft reference** → a removed/renamed widget leaves
  orphan `DashboardLayoutItem` rows. Mitigation: render-time skip of unresolved
  widgetIds; the rows are harmless and can be GC'd by a later maintenance pass.
- **Capability detection by `instanceof`/duck-typing on a dynamic component** → must
  run against the resolved component instance, not the class; mitigated by checking
  the `ComponentRef.instance` after the lazy component mounts.
- **`<gridster>` requires explicit height** → the facade owns the height; a parent
  that collapses to zero height hides the grid. Documented in the facade's story.
- **Edit-mode-only drag could surprise users expecting always-on drag** → the
  explicit edit button is the standard pattern (and the deliberate D6 trade-off for a
  calm read path).

## Migration Plan

- No data migration: `dashboard` aggregates are new tables. The catalyst generate
  produces the Sequelize migrations; first deploy creates empty tables.
- Rollback: the dashboard BC is additive and installable. Removing it leaves
  `@aurora` widget declarations dangling (still compiling, never rendered) — exactly
  the designed "compiles without the BC" property. Dropping the two new tables is a
  clean rollback with no cross-BC FK to untangle (`avoidConstraint: true`).
- Dependency install (`angular-gridster2`, `echarts`) is the only non-additive step;
  pin versions in `package.json` + `pnpm.overrides`.

## Open Questions

- _None blocking._ The `roleId` template story is deliberately deferred (D8); the
  exact catalog UX (modal vs. side panel for "add widget") is an implementation
  detail left to apply, constrained only by the explicit-edit-mode decision (D6).
