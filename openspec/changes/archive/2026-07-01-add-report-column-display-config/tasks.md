## 1. Backend — type + engine propagation + GraphQL contract

- [x] 1.1 Add `ColumnDisplay` type (serializable, no functions) to `report-cube.types.ts`: `label?` (moved from top-level), `columnType?`, `size?`, `minSize?`, `sortable?`, `filterable?`, `exportable?`, `searchable?`, `align?` (`'left'|'right'` — center removed), `cellRenderer?`. Excluded: `hidden` (was never a DataTableColumnDef field, never wired — real mechanism is columnVisibility, out of scope); `relation` (N/A — report rows are positional unknown[][] with engine-assigned accessors); `sticky` (deferred). Remove top-level `label?` from `CubeDimension` and `CubeMeasure` (moved to `display.label`). Add `display?: ColumnDisplay` to `CubeDimension` and `CubeMeasure`. Add `display?` to the `ColumnMeta` result type.
- [x] 1.2 (TDD) In `report-query.builder.spec.ts`, add a failing test: `buildColumnMeta` copies each column's `display` into the emitted `ColumnMeta`. Then implement the propagation in `buildColumnMeta` (`report-query.builder.ts`).
- [x] 1.3 Add `display: JSON` to the `ReportingColumnMeta` type in `@api/reporting/report/graphql/reporting-report.graphql`; ensure the resolver/handler returns `display` on each column meta.
- [x] 1.4 Regenerate the GraphQL typings (`graphql:types`) and confirm `@api/graphql` exposes `display` on `ReportingColumnMeta`.
- [x] 1.5 Verify backend: `tsc --noEmit` clean (ignore the pre-existing hub-reorder error) and `jest --testPathPatterns report-engine` green.

## 2. Frontend — mapper + column builder + cell-renderer registry

- [x] 2.1 Add a serializable `ColumnDisplay` type + `display?: ColumnDisplay` to `ReportColumnMeta` in `@aurora/report-viewer/report-viewer.types.ts`.
- [x] 2.2 Map `display` in `execute-report.mappers.ts` (`mapGqlResultToFE`) from the GraphQL JSON onto `ReportColumnMeta`.
- [x] 2.3 Add a cell-renderer registry (`Map<string, CellFactory>`) in `@aurora/report-viewer` with a `provideReportCellRenderer(key, factory)` (or static map) and a resolver. Include `BOOLEAN` as a built-in.
- [x] 2.4 (TDD) Add failing unit tests to `build-report-columns.spec.ts`: (a) display data hints (`size`, `minSize`, `sortable`, `filterable`, `exportable`, `searchable`, `align` — `hidden` removed) applied to the `DataTableColumnDef`; (b) `display.label` used as header (priority: display.label > meta.label > meta.key); (c) `columnType` selects the cell renderer, extending the existing `BOOLEAN` case, with role fallback when absent; (d) `cellRenderer` key resolves via the registry and falls back to `columnType`/role when unregistered; (e) absent `display` reproduces the current role-based column.
- [x] 2.5 Implement the interpretation in `build-report-columns.ts`: apply data hints; `switch (display.columnType)` for the cell (fallback to role); resolve `display.cellRenderer` via the registry with graceful fallback.
- [x] 2.6 Verify frontend: `ng test --include="**/build-report-columns.spec.ts"` green and full `pnpm --filter aurora-front build` succeeds.

## 3. Demo cube + verification gate

- [x] 3.1 Add `display` to a column of `accounts-by-role.cube.ts` (e.g. `total_accounts` → `columnType: 'NUMBER'`, `align: 'right'`, `size`/`minSize`) without breaking the default.
- [x] 3.2 Verify end-to-end in the browser (Chrome): the demo column reflects the display config (width/align/format).
- [x] 3.3 Run `/code-review` in fresh context on the full diff (presentation change, no security surface) and fix confirmed findings before archive. Note: the two code-review findings that triggered this correction pass (`hidden` no-op and `align:center` type-only collapse) have been resolved by this design correction: `hidden` removed entirely from both types; `align` narrowed to `'left'|'right'`; `searchable` added; `label` moved into `display`.
