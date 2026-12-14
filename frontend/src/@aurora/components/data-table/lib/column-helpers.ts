import { flexRenderComponent, type ColumnPinningState } from '@tanstack/angular-table';
import { SortButton } from '../components/sort-button.component';
import {
  CUSTOM_FIELD_FILTER_OPERATORS,
  FILTER_OPERATORS_BY_TYPE,
  type ColumnCustomField,
  type ColumnFilterSpec,
  type DataTableColumnDef,
  type FilterableColumn,
  type FilterOperator,
  type LabeledColumn,
} from '../types';

/**
 * Builds the initial `ColumnPinningState` for TanStack's column pinning from
 * the declarative `sticky` field on each `DataTableColumnDef`. Columns
 * declaring `sticky: 'left'` (in declaration order) seed `left`; same for
 * `sticky: 'right'` and `right`. The resulting state is passed to
 * `initialState.columnPinning` when the table is created.
 */
export function derivePinningState<T>(columns: DataTableColumnDef<T>[]): ColumnPinningState {
  const left: string[] = [];
  const right: string[] = [];
  for (const column of columns) {
    if (!column.id) continue;
    if (column.sticky === 'left') left.push(column.id);
    else if (column.sticky === 'right') right.push(column.id);
  }
  return { left, right };
}

/**
 * Resolves a label that can be either a static string or a function returning a string.
 */
export function resolveLabel(label: string | (() => string)): string {
  return typeof label === 'function' ? label() : label;
}

/**
 * Adds default SortButton headers to columns with `sortable: true`, a `label`, and no
 * explicit `header`. Called internally by `useDataTable`.
 *
 * Alignment note — two coexisting paths for header alignment:
 * - String/non-sortable headers: the `isHeaderRightAligned` predicate adds `text-right`
 *   to the inner `<div>` wrapping the rendered string inside `*flexRender`.
 * - Sortable headers: `SortButton` receives `align` here and applies `!justify-end` on
 *   its own `<button>`. The inner `<div>` path is bypassed because `flexRenderComponent`
 *   replaces the string slot entirely. Both paths are driven by `colDef.align`.
 */
export function applySortHeaders<T>(columns: DataTableColumnDef<T>[]): DataTableColumnDef<T>[] {
  return columns.map((col) => {
    if (col.header || !col.label) return col;
    const labelFn = typeof col.label === 'function' ? col.label : () => col.label as string;
    // Without a header TanStack renders the column id, so a non-sortable column gets its label as text.
    if (!col.sortable) return Object.assign({}, col, { header: () => labelFn() });
    return Object.assign({}, col, {
      header: () =>
        flexRenderComponent(SortButton, {
          inputs: { label: labelFn(), align: col.align },
        }),
    });
  });
}

/**
 * The operators a filterable column accepts: the six pre-change ones for a custom-field column
 * (it keeps free text), the set of its declared filter type otherwise. The single source for the
 * filter UI and the working-state parser.
 */
export function filterOperatorsOf(column: {
  readonly filter: ColumnFilterSpec;
  readonly customField?: ColumnCustomField;
}): readonly FilterOperator[] {
  if (column.customField !== undefined) return CUSTOM_FIELD_FILTER_OPERATORS;
  return FILTER_OPERATORS_BY_TYPE[column.filter.type];
}

export function getFilterableColumns<T>(columns: DataTableColumnDef<T>[]): FilterableColumn[] {
  return columns.flatMap((col) => {
    if (col.filterable !== true || !col.id || !col.label) return [];
    return [
      {
        key: col.id,
        label: resolveLabel(col.label),
        filter: col.filter,
        operators: filterOperatorsOf(col),
      },
    ];
  });
}

export function getExportableColumns<T>(columns: DataTableColumnDef<T>[]): LabeledColumn[] {
  return columns
    .filter(
      (col): col is DataTableColumnDef<T> & { id: string; label: string | (() => string) } =>
        !!col.exportable && !!col.id && !!col.label,
    )
    .map((col) => ({
      key: col.id,
      label: resolveLabel(col.label),
      // numeric: propagated only when true — feeds the CSV/XLS export generator
      // (generateExportCsv), which writes it as an unquoted number instead of quoted text.
      ...(col.numeric ? { numeric: true } : {}),
    }));
}

export function getToggleableColumns<T>(columns: DataTableColumnDef<T>[]): LabeledColumn[] {
  return columns
    .filter(
      (col): col is DataTableColumnDef<T> & { id: string; label: string | (() => string) } =>
        !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: resolveLabel(col.label) }));
}

export function getSearchableColumnIds<T>(columns: DataTableColumnDef<T>[]): string[] {
  return columns
    .filter((col): col is DataTableColumnDef<T> & { id: string } => !!col.searchable && !!col.id)
    .map((col) => col.id);
}
