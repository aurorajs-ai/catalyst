## Why

Report columns are generated dynamically at runtime (a report has no `.columns.ts`): the cube's `dimensions`/`measures` flow through `buildColumnMeta` (backend) → `ReportingColumnMeta` (GraphQL) → `mapGqlResultToFE` → `buildReportColumns` (frontend) → `au-data-table`. Today rendering is standardized **only by role** — dimension = left text, measure = right-aligned number, boolean = `BooleanCell`. There is no way for the cube author to control an individual column's presentation (width, sort/filter/export toggles, number/date/boolean format, alignment, visibility) the way a conventional listing does in its `.columns.ts`.

The obstacle is the boundary: a `DataTableColumnDef` mixes serializable data (`size`, `sortable`, `columnType`…) with **functions** (`cell`, `label: () => …`, `accessorFn`) that cannot cross GraphQL, and the backend cube must not import frontend/TanStack types. So we cannot simply embed a `DataTableColumnDef` in the cube. We need a **serializable** per-column config in the cube plus a frontend interpreter that owns the function parts.

## What Changes

- Add an optional, **serializable** `display` config to each cube dimension/measure — data only, no functions. Guiding principle: `DataTableColumnDef` is the source of truth; `display` is its serializable projection. Fields: `label` (moved from top-level), `columnType`, `size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable`, `align` (`left`|`right`), and `cellRenderer` (a string key). Excluded: `hidden` (was never a `DataTableColumnDef` field and was never wired — the real mechanism is `columnVisibility`, out of scope); `relation` (not applicable — report rows are positional `unknown[][]` with engine-assigned accessors; no Sequelize `include` to derive); `sticky` (deferred — column-pinning quirk).
- Move the `label` authoring from a top-level field on `CubeDimension`/`CubeMeasure` into `display.label`. `buildColumnMeta` resolves `ColumnMeta.label` as `display?.label ?? key`. The top-level `ColumnMeta.label` field is preserved (it is the resolved header consumed by the frontend and exporters).
- Propagate `display` through the existing pipeline: `buildColumnMeta` includes it in `ColumnMeta`; the GraphQL `ReportingColumnMeta` carries it as a `JSON` scalar; the frontend `ReportColumnMeta` maps it; `buildReportColumns` interprets it into the `DataTableColumnDef` (applying the data hints and choosing the `cell` function by `columnType`, extending the existing `BOOLEAN` case).
- Add a frontend **cell-renderer registry** (`Map<string, CellFactory>`): a cube references a bespoke cell by serializable `cellRenderer` key; the function lives on the frontend, resolved by name (dependency inversion by name — the same idiom used across Aurora). Fallback to `columnType` when the key is unregistered.
- Demonstrate on the `accounts-by-role` cube (e.g. `total_accounts` → `columnType: 'NUMBER'`, `align: 'right'`, `size`/`minSize`).
- **Backward compatible**: when `display` is absent, the current role-based rendering is unchanged.

Out of scope: `sticky`/column-pinning (deferred — relies on the data-table pinning quirk, add later when a wide report needs it); per-instance/editable display (the `display` is dev-authored in the cube, immutable — consistent with "the cube is code / the security boundary").

## Capabilities

### New Capabilities
- `report-column-display`: declarative, serializable per-column presentation config on report cubes, interpreted at runtime by the report viewer's column builder; includes a frontend cell-renderer registry keyed by name.

### Modified Capabilities
<!-- None: the base reporting subsystem is not yet archived to openspec/specs/, so this ships as a self-contained new capability. -->

## Impact

- **Backend** (`@aurora/modules/report-engine`): new `ColumnDisplay` type (fields: `label`, `columnType`, `size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable`, `align` (`left`|`right`), `cellRenderer`; NO `hidden`, NO `relation`, `sticky` deferred) + `display?` on `CubeDimension`/`CubeMeasure` in `report-cube.types.ts`; top-level `label` removed from `CubeDimension`/`CubeMeasure` (moved to `display.label`); `buildColumnMeta` in `report-query.builder.ts` resolves `ColumnMeta.label` from `display?.label ?? key` and propagates `display` into `ColumnMeta`.
- **GraphQL contract** (`@api/reporting/report/graphql/reporting-report.graphql`): `ReportingColumnMeta` gains a `display: JSON` field; regenerate `@api/graphql` via `graphql:types`.
- **Frontend** (`@aurora/report-viewer`): `ReportColumnMeta.display?`; `execute-report.mappers` maps it; `buildReportColumns` interprets it; new cell-renderer registry (`provideReportCellRenderer` + a `Map`).
- **Demo**: `@app/reporting/report/infrastructure/cubes/accounts-by-role.cube.ts` uses `display` on one column.
- No security surface (presentation only, not authorization). No DB/schema change. No new dependency.
