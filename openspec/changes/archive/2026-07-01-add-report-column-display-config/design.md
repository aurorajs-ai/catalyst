## Context

Report columns are data-driven: the cube's `dimensions`/`measures` → `buildColumnMeta` (backend, `report-query.builder.ts`) → `ReportingColumnMeta` (GraphQL) → `mapGqlResultToFE` → `buildReportColumns` (frontend, `@aurora/report-viewer`) → `au-data-table`. Rendering is standardized by role only. We want per-column declarative control from the cube, but a `DataTableColumnDef` (TanStack + Aurora extensions) mixes serializable data with functions (`cell`, `label: () => …`, `accessorFn`) and lives in the frontend. The cube is backend, is the security boundary, and its column metadata crosses GraphQL as JSON.

## Goals / Non-Goals

**Goals:**
- Let the cube author declare per-column presentation (width, sort/filter/export, type/format, alignment, visibility, and bespoke cell by name) with a serializable config.
- Keep all functions (cell renderers, label translation, accessors) on the frontend; the cube references them by serializable name.
- Zero backend→frontend/TanStack coupling; the GraphQL JSON is the wire contract.
- Fully backward compatible: absent `display` = today's role-based rendering.

**Non-Goals:**
- `sticky`/column-pinning (deferred — relies on the data-table pinning quirk; add when a wide report needs it).
- Per-instance/editable display; `display` is dev-authored in the cube, immutable.
- Changing the accessor model (rows stay positional `unknown[][]`; accessors remain engine-assigned by index).

## Decisions

### D1 — `display` is a serializable, data-only config on cube columns
Add `ColumnDisplay` to `report-cube.types.ts` and `display?: ColumnDisplay` to `CubeDimension`/`CubeMeasure`.

**Guiding principle:** `DataTableColumnDef` is the source of truth; `display` is its serializable projection. Every field in `display` has a direct counterpart in `DataTableColumnDef` (or is a serializable proxy for a function-typed field).

**Fields (all optional, all serializable):**
- `label`: human-readable header — moved here from the top-level `CubeDimension.label`/`CubeMeasure.label` so all presentational config lives in one place. `buildColumnMeta` resolves `ColumnMeta.label` as `display?.label ?? key`.
- `columnType` ('BOOLEAN'|'NUMBER'|'DATE'|'STRING'|'ENUM'|'TIMESTAMP' — mirrors the data-table column-type enum by VALUE, not by importing the frontend type): serializable proxy for the `cell` function.
- `size`, `minSize`: column width hints.
- `sortable`, `filterable`, `exportable`: mirror the same fields on `DataTableColumnDef`.
- `searchable`: mirrors `DataTableColumnDef.searchable`.
- `align` ('left'|'right' — center removed: there is no center-alignment mechanism in the data-table).
- `cellRenderer` (string key): serializable proxy for a bespoke `cell` function (D4).

**Excluded fields and rationale:**
- `hidden`: removed. It was never a `DataTableColumnDef` field and was never wired (the real mechanism is the table's `columnVisibility`, out of scope). Keeping it would be a dead hint with false confidence.
- `relation`: not added. `DataTableColumnDef.relation` exists for Sequelize `include` derivation, but report rows are positional `unknown[][]` with engine-assigned accessors by index — there is no `include` to derive.
- `sticky`: deferred — depends on the column-pinning quirk documented in project memory; add when a wide report needs it.

No function-typed fields — enforced by review; the backend never imports TanStack.

### D2 — Wire contract: `display` as a `JSON` scalar on `ReportingColumnMeta`
Add `display: JSON` to the `ReportingColumnMeta` SDL type (not 8 scalar fields) — it is open-ended presentation metadata, so a JSON blob avoids SDL churn and keeps future fields additive without regen. Regenerate `@api/graphql` via `graphql:types`. `buildColumnMeta` copies each column's `display` into the emitted `ColumnMeta`.

### D3 — Frontend interprets `display`; functions live here
`ReportColumnMeta` gains `display?`; `mapGqlResultToFE` maps the JSON blob as-is (no field whitelisting — the whole JSON is cast to `ColumnDisplay`, so `label` and `searchable` survive automatically). `buildReportColumns` applies the data hints:
- Header label: `display?.label ?? meta.label ?? meta.key` (display.label is highest priority).
- `size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable` applied directly to the `DataTableColumnDef`.
- `align` via the existing `headerAlign`/cell-align mechanism (left|right only; center removed — no data-table mechanism for it).
- `hidden` handling removed — it was a no-op (never a `DataTableColumnDef` field).
- Cell function selected via a `switch (columnType)` that EXTENDS the existing `BOOLEAN` case, falling back to the current role-based renderer when `columnType` is absent.

### D4 — Bespoke cells via a named registry (dependency inversion by name)
A frontend registry `Map<string, CellFactory>` (exposed via `provideReportCellRenderer('key', factory)` or a static map) resolves `display.cellRenderer`. This mirrors the Aurora idiom of the backend referencing behavior by serializable name and the frontend owning the implementation. Unregistered key → fall back to `columnType`/role (never throw), so a stale key degrades gracefully instead of breaking the report.

### D5 — Backward compatibility by omission
Every branch guards on presence: `display?.columnType`, `display?.size`, etc. Absent `display` produces the exact current `DataTableColumnDef`. Existing reports (and the pilot-free `accounts-by-role` default) are unaffected; the demo adds `display` to one column to exercise the path.

## Risks / Trade-offs

- **JSON wire field loses compile-time typing across the boundary.** Mitigation: the frontend `ColumnDisplay` type + the mapper validate/shape it; it is presentation-only (no security/data-integrity impact), so a malformed hint degrades rendering, never leaks data.
- **Two parallel `ColumnDisplay` types (backend + frontend) can drift.** Accepted: the GraphQL JSON is the contract; both sides are small and covered by tests. Alternative (shared package) is heavier than warranted.
- **`cellRenderer` registry is global frontend state.** Mitigation: keys are namespaced by convention; unregistered → graceful fallback; the registry is opt-in (most columns use `columnType`).
- **Scope creep toward a full column DSL.** Mitigation: ship the agreed subset only; `sticky` and richer formatting are explicit follow-ups.
