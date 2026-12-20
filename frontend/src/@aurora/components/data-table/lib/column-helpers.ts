import type { ColumnPinningState, RowData } from '@tanstack/angular-table';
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
import { auroraRenderComponent } from './table-engine';

/**
 * Builds the initial `ColumnPinningState` for TanStack's column pinning from
 * the declarative `sticky` field on each `DataTableColumnDef`. Columns
 * declaring `sticky: 'left'` (in declaration order) seed the engine's `start`
 * region; `sticky: 'right'` seeds `end`. `sticky` keeps its physical vocabulary
 * because hand-written lists declare it.
 */
export function derivePinningState<T extends RowData>(
  columns: DataTableColumnDef<T>[],
): ColumnPinningState {
  const start: string[] = [];
  const end: string[] = [];
  for (const column of columns) {
    if (!column.id) continue;
    if (column.sticky === 'left') start.push(column.id);
    else if (column.sticky === 'right') end.push(column.id);
  }
  return { start, end };
}

/**
 * Resolves a label that can be either a static string or a function returning a string.
 */
export function resolveLabel(label: string | (() => string)): string {
  return typeof label === 'function' ? label() : label;
}

/**
 * Wraps a function-valued `cell` so it reads `refreshOn` first: `FlexRender` caches the cell
 * content in a `computed`, so a cell that calls `translate()` only re-runs when a signal it read
 * changes. Cells that are not functions, and columns with no `refreshOn`, come back unchanged.
 */
function withRefreshingCell<T extends RowData>(
  col: DataTableColumnDef<T>,
  refreshOn: (() => unknown) | undefined,
): DataTableColumnDef<T> {
  const cell = col.cell;
  if (typeof cell !== 'function' || !refreshOn) return col;
  return Object.assign({}, col, {
    cell: (context: Parameters<typeof cell>[0]) => {
      refreshOn();
      return cell(context);
    },
  });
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
 *
 * `refreshOn` is read inside every header function it builds: the engine caches a header's
 * result in a `computed`, so a signal passed here is what makes a translated label re-render
 * (a label function alone reads no signal). See `deriveTranslationsVersionSignal`.
 */
export function applySortHeaders<T extends RowData>(
  columns: DataTableColumnDef<T>[],
  refreshOn?: () => unknown,
): DataTableColumnDef<T>[] {
  return columns.map((column) => {
    const col = withRefreshingCell(column, refreshOn);
    if (col.header) {
      // An explicit header function (the generator emits them for many-to-many columns) can
      // translate too: it must read `refreshOn` like the ones built below. Other headers stay as is.
      const explicitHeader = col.header;
      if (typeof explicitHeader !== 'function' || !refreshOn) return col;
      return Object.assign({}, col, {
        header: (context: Parameters<typeof explicitHeader>[0]) => {
          refreshOn();
          return explicitHeader(context);
        },
      });
    }
    if (!col.label) return col;
    const labelFn = typeof col.label === 'function' ? col.label : () => col.label as string;
    // Without a header TanStack renders the column id, so a non-sortable column gets its label as text.
    if (!col.sortable) {
      return Object.assign({}, col, {
        header: () => {
          refreshOn?.();
          return labelFn();
        },
      });
    }
    return Object.assign({}, col, {
      header: () => {
        refreshOn?.();
        return auroraRenderComponent(SortButton, {
          inputs: { label: labelFn(), align: col.align },
        });
      },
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

export function getFilterableColumns<T extends RowData>(
  columns: DataTableColumnDef<T>[],
): FilterableColumn[] {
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

export function getExportableColumns<T extends RowData>(
  columns: DataTableColumnDef<T>[],
): LabeledColumn[] {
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

export function getToggleableColumns<T extends RowData>(
  columns: DataTableColumnDef<T>[],
): LabeledColumn[] {
  return columns
    .filter(
      (col): col is DataTableColumnDef<T> & { id: string; label: string | (() => string) } =>
        !!col.id && !!col.label,
    )
    .map((col) => ({ key: col.id, label: resolveLabel(col.label) }));
}

export function getSearchableColumnIds<T extends RowData>(
  columns: DataTableColumnDef<T>[],
): string[] {
  return columns
    .filter((col): col is DataTableColumnDef<T> & { id: string } => !!col.searchable && !!col.id)
    .map((col) => col.id);
}
