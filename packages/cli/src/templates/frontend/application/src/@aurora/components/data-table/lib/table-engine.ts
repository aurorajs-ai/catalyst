import {
  FlexRender,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  flexRenderComponent,
  injectFlexRenderContext,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type CellContext,
  type Column,
  type ColumnDef,
  type HeaderContext,
  type Row,
  type RowData,
  type Table,
} from '@tanstack/angular-table';

/**
 * The single place that names the table engine for the whole frontend: generated and hand-written
 * code reaches it only through these Aurora names, so an engine major is absorbed inside `@aurora`.
 *
 * The sort functions are the ones the engine's `'auto'` sort resolution picks (text, alphanumeric,
 * datetime); an unregistered one silently falls back to `basic`.
 */
export const auroraTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnFilteringFeature,
  columnVisibilityFeature,
  columnOrderingFeature,
  columnPinningFeature,
  rowSelectionFeature,
  columnSizingFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type AuroraFeatures = typeof auroraTableFeatures;

export type AuroraCellContext<T extends RowData, V = unknown> = CellContext<AuroraFeatures, T, V>;
export type AuroraHeaderContext<T extends RowData, V = unknown> = HeaderContext<
  AuroraFeatures,
  T,
  V
>;
export type AuroraColumnDef<T extends RowData, V = unknown> = ColumnDef<AuroraFeatures, T, V>;
export type AuroraTable<T extends RowData> = Table<AuroraFeatures, T>;
export type AuroraRow<T extends RowData> = Row<AuroraFeatures, T>;
export type AuroraColumn<T extends RowData, V = unknown> = Column<AuroraFeatures, T, V>;

export {
  flexRenderComponent as auroraRenderComponent,
  injectFlexRenderContext as injectAuroraRenderContext,
};

/**
 * A `const`, not `export { FlexRender as AuroraRender }`: the Angular compiler resolves the
 * directives of an `imports: [AuroraRender]` through this declaration and, through a bare
 * re-export, emits a relative path into `node_modules/.pnpm` that the bundler cannot resolve.
 */
export const AuroraRender = FlexRender;
