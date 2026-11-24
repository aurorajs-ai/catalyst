## Why

A dashboard widget today is a **bespoke component**: each one hand-writes its own Apollo query,
state, formatting, refresh, and chrome. That makes every widget a small project, so the catalog
stays tiny — and a tiny catalog is a weak sales asset. Aurora Catalyst is sold as a platform where
dashboards **compose themselves** from a library of polished widgets; that promise needs a broad,
ready-made catalog on day one.

This change drives the marginal cost of a widget toward **config, not code**. The bet is
supply-driven: if adding a widget costs a handful of declarative lines instead of a new component,
widgets proliferate — and a broad, polished catalog becomes the platform's shop window. This is a
deliberate Framework-mode capability investment (the YAGNI/HR-MODES-001 caution applies to
Solution-mode defensive workarounds, not to this), built on the widget module already shipped
(`@aurora/modules/widget`, commits 7ad5bb06 / 95a4c2af).

## What Changes

- Add a small set of **generic widget archetypes** in `@aurora/modules/widget/archetypes`: **Stat**
  (value + delta + sparkline), **Chart** (ECharts area/bar/line/pie selected by config), **Table**
  (paginated). The full set ships together — catalog breadth is the point.
- Extend the contract so the **same archetype serves many catalog entries via per-instance config**:
  widget definitions carry `inputs` passed to the mounted component through
  `[ngComponentOutletInputs]`. Authoring stays type-safe via per-archetype factories
  (`defineStatWidget` / `defineChartWidget` / `defineTableWidget`) over a heterogeneous registry.
- Introduce a **data-source port** (HR-PORTS-001): the archetype in `@aurora` never imports a BC;
  the BC supplies the source. The primary form is **declarative and explicit** (operation +
  query/variables + mapper) so the operation and its cost are auditable; a raw `Observable` remains
  as an escape hatch. Consumes `@aurora/modules/graphql`. Archetypes implement `RefreshableWidget`
  once, so every catalog widget is refreshable for free.
- Widen widget visibility gating to **`permission?: string | string[]`** (require-all). Make the
  two gates explicit: the API `@Auth` is the **security** boundary (server-side, 403); the widget
  `permission` is **visibility/UX only** and, by convention, mirrors the `@Auth` permission(s) of
  the operation(s) it consumes (visibility = access). Not BREAKING — `string` stays valid.
- Establish the **schema-first path for aggregations**: `count/sum/max/min/getRaw` are commonly in
  each aggregate's `excludedOperations`; powering an aggregation widget means enabling the op in
  `blueprint/<bc>/<aggregate>.aurora.yaml` + `catalyst generate`, gating it with `@Auth`, and
  reflecting that permission in the widget. Cross-references `catalyst-cli` / `catalyst-schema`.
- Establish a **volumetry guardrail**: data sources aggregate server-side and return scalars/small
  series; never `getRaw` or a large `limit` to compute client-side; time-window where relevant;
  aggregated/filtered columns indexed; mind refresh × N-widgets load cost.
- Migrate the two existing IAM widgets (stat, pie chart) onto the Stat/Chart archetypes as the
  first proof, and validate the data-source + archetype contracts against **4-6 realistic target
  widgets across BCs (IAM, OAuth)** — not just the two we have — to avoid a Potemkin catalog.

## Capabilities

### New Capabilities

- `widget-archetypes`: the generic Stat / Chart / Table archetype components, their configurable
  rendering behavior, per-instance config mounting, type-safe authoring factories, and the
  automatic `RefreshableWidget` behavior.
- `widget-data-source`: the data-source port contract — the explicit/declarative primary form and
  the raw escape hatch, the @aurora-never-imports-a-BC rule, and the server-side-aggregation /
  bounded-result (volumetry) requirements.
- `widget-permission-gating`: `permission: string | string[]` require-all semantics, and the
  explicit separation of API `@Auth` (security) from widget `permission` (visibility), including
  the "mirror the consumed operation's permission" convention.

### Modified Capabilities

<!-- None: the widget contract shipped without an OpenSpec spec, so its extensions are captured by
     the new capabilities above rather than as deltas against an existing spec. -->

## Impact

- **Frontend `@aurora/modules/widget`**: new `archetypes/`; `AuroraWidgetDef` gains `inputs`/config
  and `permission: string | string[]`; `filterWidgets` gains require-all semantics.
- **Dashboard page/tile**: `[ngComponentOutletInputs]` added where the widget component is mounted.
- **Consumed framework**: `@aurora/components/chart` (Chart archetype), `@aurora/modules/graphql`
  (data sources). No new third-party dependency (ECharts and Iconify already present).
- **IAM widgets** (`iam.widgets.ts` + the two widget components): migrated to archetypes.
- **Backend / schema**: for validation widgets that need aggregations, enable ops in
  `blueprint/<bc>/<aggregate>.aurora.yaml` `excludedOperations` + `catalyst generate` (adds
  `@Auth`-gated GraphQL operations — a deliberate, reviewed API-surface change per widget).
- **Skill (adoption ramp)**: `catalyst-widget-creator` (frontend) with the two-path gate
  (fit-archetype declarative vs bespoke-pattern), the enable-op-in-YAML step, the volumetry gate,
  and the "graduate a recurring bespoke shape into an archetype" rule. Scope decision (this change
  vs follow-up) deferred to design/tasks. Requires `REGISTRY.md` sync.
- **Compliance**: HR-PORTS-001 (archetype consumes the port; BC provides the adapter). No BREAKING
  changes for existing consumers.
