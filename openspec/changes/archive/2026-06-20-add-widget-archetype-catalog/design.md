## Context

The widget module shipped (`@aurora/modules/widget`): `AuroraWidgetDef` (id, translation,
description, iconUrl, permission?, category?, component, span), the `AURORA_WIDGET` registry,
`provideWidget`, `filterWidgets`, and the `RefreshableWidget` capability. Today a widget's
`component` is a bare `Type<unknown>` mounted by the dashboard page via `[ngComponentOutlet]` with
**no inputs**, so each widget is a bespoke component that hand-writes its own query, state,
formatting, and refresh. Two such widgets exist (IAM stat, IAM pie chart).

Two reusable facades already exist and will be consumed, not rebuilt: `@aurora/components/chart`
(ECharts) and `@aurora/modules/graphql` (Apollo data-access: fetchers + composables). The grid,
tile, catalog, persistence, and CDN-icon rendering are done and out of scope here.

## Goals / Non-Goals

**Goals:**
- Three configurable archetypes in `@aurora/modules/widget/archetypes`: **Stat**, **Chart**, **Table**.
- Authoring a widget that fits an archetype = **declarative config**, no new component.
- A **data-source port** so archetypes (in `@aurora`) never import a BC; the BC supplies the source.
- **Type-safe authoring** over a heterogeneous registry via per-archetype factories.
- `permission: string | string[]` (require-all); explicit API-`@Auth`-vs-widget-visibility separation.
- A documented **schema-first path** to enable aggregation operations, and a **volumetry guardrail**.
- Migrate the two IAM widgets to archetypes; validate the contracts against 4-6 realistic widgets.
- Ship the `catalyst-widget-creator` skill as the adoption ramp.

**Non-Goals:**
- A separate component per chart type (Chart is ONE component selected by `chartType`).
- A drag-and-drop / no-code widget builder UI; widgets are still declared in code via `provideWidget`.
- Server-stored widget definitions, or changes to the grid / tile / layout persistence.
- Auto-enabling aggregation operations (each enablement stays manual and reviewed).
- Reworking the full TanStack data-table; the Table archetype is a compact read-only view.

## Decisions

### D1 — Per-instance config via `[ngComponentOutletInputs]`
Extend `AuroraWidgetDef` with `inputs?: Record<string, unknown>`. The page mounts the widget with
`[ngComponentOutlet]="componentFor(id)" [ngComponentOutletInputs]="inputsFor(id)"`. The archetype
declares `input()`s for its config + data source. **Why:** native Angular mechanism, zero new
infra, one archetype instance per catalog entry. *Alternatives:* a DI token per widget (heavy,
per-widget providers) or a subscribing wrapper (reinvents `ngComponentOutletInputs`).

### D2 — Type-safe authoring via factories over a type-erased registry
The registry token stays heterogeneous: `inputs` is `Record<string, unknown>` at the
`AuroraWidgetDef` level (the multi-token holds many shapes; it cannot carry one generic `T`).
Type-safety is restored at **authoring** time with per-archetype factories that return a correctly
shaped def: `defineStatWidget(cfg: StatWidgetConfig): AuroraWidgetDef`, `defineChartWidget(...)`,
`defineTableWidget(...)`. The BC author gets autocomplete + validation; the registry stays uniform;
each archetype reads only its own typed `input()`s. *Alternative:* a generic `AuroraWidgetDef<T>`
threaded through the registry — rejected, a multi-provider can't be generic over per-entry shapes.

### D3 — Data-source port: declarative-explicit primary + raw escape hatch
A discriminated union the BC supplies in the widget config:
```ts
type WidgetDataSource<T> =
  | { kind: 'graphql'; document; variables?; map: (raw) => T; fetchPolicy?: 'network-only' }
  | { kind: 'observable'; connect: () => Observable<T> };
```
A small `@aurora` runner executes the source (the `graphql` kind via `@aurora/modules/graphql`) and
exposes normalized `loading / value / error` signals the archetype renders. **Why declarative
primary:** the operation (`paginate`/`count`/`sum`/…) is **visible and auditable** — you can see
whether it is an enabled op and reason about its volumetry. The `observable` kind is the escape
hatch for non-GraphQL or composed sources. The BC owns the document + mapper (BC-coupled), so
HR-PORTS-001 holds: the archetype never imports BC code. *Alternatives:* raw `Observable` only
(opaque, unauditable) or declarative only (excludes non-GraphQL sources).

### D4 — Three archetypes and their boundaries
- **Stat** — scalar data source + config (`format: 'number'|'compact'|'currency'|'percent'`,
  optional `delta` source, optional `sparkline` series source). Renders a big value + delta + mini
  trend. Boundary: a single headline metric.
- **Chart** — series data source + config (`chartType: 'area'|'bar'|'line'|'pie'`, axis/legend
  config, optional ECharts `options` merge). ONE component; ECharts options derived from
  `chartType` + the mapped series. Boundary: standard chart shapes; bespoke/interactive charts go
  the bespoke path.
- **Table** — a read-only **top-N preview**: a small list of rows from the source + column
  descriptors, with **no sort / filter / pagination / row-detail** inside the widget. All real
  table interaction lives on the source list screen, one click away via the drill-down link (D9).
  Boundary: glanceable preview, not a mini-app. *Alternative:* reuse `data-table-composables` —
  rejected, it pulls the full list-screen machinery into a tile.

### D5 — `permission: string | string[]`, require-all; visibility ≠ security
Widen the field; `filterWidgets` requires the session to hold **all** listed permissions. The API
`@Auth` is the only security boundary (server-side, 403); `permission` is a client-side visibility
filter that, by convention, mirrors the `@Auth` permission(s) of the operation(s) the widget
consumes (visibility = access). The array also supports a future feature-gate combined with a data
permission. Backward-compatible: `string` stays valid.

### D6 — Schema-first aggregations, manual and reviewed
Enabling `count/sum/max/min/getRaw` = remove the op from `excludedOperations` in
`blueprint/<bc>/<aggregate>.aurora.yaml` + `catalyst generate`, then `@Auth`-gate the generated
resolver and mirror that permission in the widget. This change enables only the ops its validation
widgets need; each enablement is a reviewed API-surface decision, never automated. The Stat pattern
that needs only a count uses `paginate(limit:0) → total` (no op to enable), as the current IAM stat
already does.

### D7 — Volumetry guardrail is structural + documented, not a runtime limiter
The contract is shaped so unbounded fetches are hard: Stat takes a **scalar**, Chart a **small
series**, Table is **paginated** — no archetype exposes a "fetch raw rows to the client" path. The
declarative source makes the operation reviewable. The skill adds an explicit volumetry gate
(aggregate server-side, time-window, index the aggregated/filtered column, mind refresh × N
widgets). *Alternative:* a runtime row cap — rejected; the contract shape is a better guard than a
magic limit.

### D8 — Ship the `catalyst-widget-creator` skill in THIS change
The skill is the adoption ramp; the supply-driven thesis depends on low-friction authoring, so
shipping archetypes without the on-ramp undercuts the goal. The skill encodes the two-path gate
(fit-archetype declarative vs bespoke-pattern), the enable-op-in-YAML step, the volumetry gate, and
the "graduate a recurring bespoke shape into an archetype" rule. *Alternative:* follow-up — rejected
(decouples the capability from its adoption mechanism).

### D9 — Optional drill-down link, cross-cutting
All archetype configs accept an optional `link?: { route: string; label?: string }`. When present,
the widget renders a "see source →" affordance (`<a [routerLink]>`) to the source screen. The Table
relies on it (preview → full list); Stat and Chart may use it too (metric → its detail/list). **Why
cross-cutting:** a widget is a glanceable surface; deep interaction belongs on the real screen, and
a single drill-down affordance keeps every archetype simple while routing users to full
functionality. **HR-PORTS-001 holds:** the route is *config supplied by the BC* (e.g. `/iam/account`),
not an import — the archetype only renders the value. *Alternative:* per-archetype bespoke
navigation — rejected, redundant.

## Risks / Trade-offs

- **Wrong archetype/data-source contract from too few examples** → validate against 4-6 realistic
  target widgets across IAM/OAuth before finalizing; the `observable` escape hatch and the bespoke
  path absorb misfits without blocking.
- **Potemkin catalog (looks rich, hollow underneath)** → seeded widgets run on real queries; enable
  real aggregation ops where needed; no hardcoded demo data.
- **Aggregation op enablement widens the public API surface** → manual, `@Auth`-gated, reviewed per
  op; widget `permission` mirrors it.
- **Expensive aggregation × refresh × N widgets on dashboard load** → server-side aggregation only,
  time-window, indexing; the per-dashboard fan-out is the known list-resolver N+1 pattern (already
  documented) — keep widget counts and refresh cadence sane.
- **Type erasure at the registry** → factories restore authoring-time safety; only each archetype
  reads its own inputs, so the `unknown` registry shape is contained.
- **Static inputs** → `inputs` are set once per def (not reactive). Sufficient for config/data-source
  declarations; if a widget ever needs reactive config, revisit (out of scope).

## Migration Plan
Additive and backward-compatible: `permission` widening and `inputs` are optional; existing
`provideWidget(...)` calls keep working. Steps: (1) add archetypes + data-source runner + factories;
(2) extend the contract + `filterWidgets` + page mounting; (3) migrate the two IAM widgets to
`defineStatWidget`/`defineChartWidget` (red→green per archetype); (4) add validation widgets across
BCs, enabling aggregation ops where required; (5) ship the skill + sync `REGISTRY.md`. No data-model
change, so rollback is reverting code (and re-excluding any enabled op in YAML + regenerate).

## Resolved Decisions (from exploration)
- **Stat delta + sparkline**: in the MVP archetype, **optional** — rendered when the config supplies
  their data sources, otherwise just the headline value.
- **Table**: read-only **top-N preview** + drill-down link (D9); no in-widget table interaction.
- **Drill-down link**: cross-cutting optional `link` on every archetype (D9).

## Open Questions
- **`WidgetDataSource` exact shape**: finalize the discriminated union (and whether a `poll`/refresh
  interval belongs in it) during the specs phase.
- **Which 4-6 validation widgets** across IAM/OAuth/HUB to seed (decide before tasks).
