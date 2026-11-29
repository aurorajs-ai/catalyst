import { computed, type Signal } from '@angular/core';
import type { ColumnPinningState, Row } from '@tanstack/angular-table';
import type { Observable } from 'rxjs';
import { buildFilterWhere } from '../../components/data-table/lib/build-filter-where';
import { buildSearchWhere } from '../../components/data-table/lib/build-search-where';
import { buildSortOrder } from '../../components/data-table/lib/build-sort-order';
import { derivePinningState } from '../../components/data-table/lib/column-helpers';
import type {
  CustomFieldFilter,
  CustomFieldSearchColumn,
} from '../../components/data-table/lib/custom-field-column';
import {
  toColumnFilters,
  toFilterTree,
} from '../../components/data-table/lib/filter-tree-adapters';
import {
  DEFAULT_PAGE_SIZE,
  type ColumnFilter,
  type DataTableColumnDef,
  type DataTableData,
  type LabeledColumn,
  type ServerTableState,
  type TableSortState,
  type TableWorkingState,
} from '../../components/data-table/types';
import type { QueryStatement, RelationsBlock, WhereClause } from '../../query-dsl';
import { useTableColumnOrder } from '../atoms/data-table/use-table-column-order';
import { useTableColumnPinning } from '../atoms/data-table/use-table-column-pinning';
import { useTableColumnVisibility } from '../atoms/data-table/use-table-column-visibility';
import { useTableData } from '../atoms/data-table/use-table-data';
import { useTableFilters } from '../atoms/data-table/use-table-filters';
import { useTablePagination } from '../atoms/data-table/use-table-pagination';
import { useTableSearch } from '../atoms/data-table/use-table-search';
import { useTableSelection } from '../atoms/data-table/use-table-selection';
import { useTableSort } from '../atoms/data-table/use-table-sort';
import { useDataTable, type DataTableResult } from './use-data-table';

export interface PaginatedDataTableConfig<T> {
  readonly paginate: (input: {
    query: QueryStatement;
    constraint?: QueryStatement;
  }) => Observable<DataTableData<T>>;
  readonly columns: DataTableColumnDef<T>[] | (() => DataTableColumnDef<T>[]);
  /**
   * Column ids to run the general (free-text) search box over. A plain
   * `string` is a static/relation column id (dot-path). A
   * `CustomFieldSearchColumn` descriptor (see `custom-field-column.ts`)
   * opts a SYNTHETIC custom-field column into general search — pass a
   * function when the synthetic column set changes at runtime (e.g. as
   * custom-field definitions load asynchronously after the component
   * mounts), a plain array when it never changes.
   */
  readonly searchableColumnIds?:
    Array<string | CustomFieldSearchColumn> | (() => Array<string | CustomFieldSearchColumn>);
  readonly defaultPageSize?: number;
  /**
   * Working state the atoms start with (typically the parsed URL state). Its `size` wins over
   * `defaultPageSize`. It only hydrates the atoms: the first fetch stays the caller's job
   * (`seed` with the resolver's page, or `refetch`).
   */
  readonly initialState?: TableWorkingState;
  /** External `where` constraint ANDed with the user's search/filter where. */
  readonly constraint?: () => WhereClause | null | undefined;
  /**
   * Translates a raw `ColumnFilter` from the generic filter UI into the
   * exact-condition `CustomFieldFilter` descriptor `buildFilterWhere`
   * expects, when the filter targets a synthetic custom-field column
   * (`resolveCustomFieldFilter` in `custom-field-column.ts` builds this).
   * Return the filter unchanged to keep default behavior for plain/relation
   * columns; return `undefined` to drop a filter that resolved to no match
   * (e.g. a select search term with no matching option) instead of emitting
   * an always-false condition. Omit entirely when the list has no
   * custom-field columns.
   */
  readonly resolveFilter?: (filter: ColumnFilter) => ColumnFilter | CustomFieldFilter | undefined;
  /**
   * Aurora Query DSL `relations` node shaping the loaded children — derive it
   * from the columns via `getRelationsNode(columns)` and pass it through
   * (node object or `undefined`, no emptiness checks needed):
   *
   *   relations: () => this.relations
   */
  readonly relations?: () => RelationsBlock | undefined;
  readonly getRowId?: (row: T, index: number) => string;
  readonly enableRowSelection?: boolean | ((row: Row<T>) => boolean);
}

export interface PaginatedDataTable<T> extends DataTableResult<T> {
  readonly data: Signal<DataTableData<T>>;
  readonly loading: Signal<boolean>;
  readonly state: Signal<ServerTableState>;
  readonly search: ReturnType<typeof useTableSearch>;
  readonly filters: ReturnType<typeof useTableFilters>;
  /** Serializable snapshot of search, sort, page, size and filter; the preset never reads or writes the URL. */
  readonly workingState: Signal<TableWorkingState>;
  refetch(): Promise<void>;
  seed(d: DataTableData<T>): void;
  setSearch(s: string): void;
  setFilters(f: ColumnFilter[]): void;
  /** Sets the sort (null clears it), resets to page 0 and refetches. */
  setSort(sort: TableSortState | null): void;
  /** Moves to a zero-based page and refetches. */
  setPage(page: number): void;
  /** Sets every atom from `state` without resetting the page and without fetching. */
  hydrate(state: TableWorkingState): void;
}

function toLabeledColumns<T>(columns: DataTableColumnDef<T>[]): LabeledColumn[] {
  const labeled: LabeledColumn[] = [];
  for (const column of columns) {
    const key = column.id ?? ('accessorKey' in column ? String(column.accessorKey) : undefined);
    if (key === undefined) continue;
    const label = typeof column.label === 'function' ? column.label() : column.label;
    labeled.push({ key, label: label ?? key });
  }
  return labeled;
}

/**
 * Canonical preset for server-paginated tables. Composes:
 *
 *  - Atoms: `useTableSearch`, `useTableSort`, `useTablePagination`,
 *    `useTableFilters`, `useTableSelection`, `useTableColumnVisibility`,
 *    `useTableColumnOrder`, `useTableData`.
 *  - Binding: `useDataTable` (preset that wires atoms ↔ TanStack Table).
 *
 * Builds the query from the atoms via the existing `data-table/lib` helpers
 * (`buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`). On every
 * change to sort / pagination / search / filters, refetch is triggered. On
 * search / filter changes, pagination is reset to `pageIndex: 0` before
 * refetching.
 *
 * Designed to replace the inline boilerplate in standard list components
 * (e.g. `tag-list.component.ts`) and to be consumed by `grid-pick-dialog`
 * and the `grid-select-multiple-elements` manager outer table.
 */
export function usePaginatedDataTable<T>(
  config: PaginatedDataTableConfig<T>,
): PaginatedDataTable<T> {
  const initial = config.initialState;
  const resolveColumns = (): DataTableColumnDef<T>[] =>
    typeof config.columns === 'function' ? config.columns() : config.columns;
  const filtersFrom = (tree: TableWorkingState['filter']): ColumnFilter[] =>
    tree === null ? [] : toColumnFilters(tree, toLabeledColumns(resolveColumns()));

  const search = useTableSearch(initial?.search);
  const sort = useTableSort(
    initial?.sort ? [{ id: initial.sort.id, desc: initial.sort.desc }] : [],
  );
  const pagination = useTablePagination(
    initial?.size ?? config.defaultPageSize ?? DEFAULT_PAGE_SIZE,
    initial?.page ?? 0,
  );
  const filters = useTableFilters(initial ? filtersFrom(initial.filter) : []);
  const selection = useTableSelection();
  const columnVisibility = useTableColumnVisibility();
  const columnOrder = useTableColumnOrder();
  // Seed pinning from declared `sticky`. Wrapped in try/catch because
  // `config.columns` may be a reactive function whose required inputs
  // aren't set at construction time (component tests). In that case we
  // start empty and the column-toggle (or external setter) applies the
  // right state when columns become available.
  let initialPinning: ColumnPinningState = { left: [], right: [] };
  try {
    initialPinning = derivePinningState(resolveColumns());
  } catch {
    /* leave empty */
  }
  const columnPinning = useTableColumnPinning(initialPinning);
  const tableData = useTableData<T>({ fetch: config.paginate });

  function buildFetchInput(): {
    query: QueryStatement;
    constraint?: QueryStatement;
  } {
    const order = buildSortOrder(sort.state());
    const offset = pagination.offset();
    const limit = pagination.limit();
    const searchableColumnIds =
      typeof config.searchableColumnIds === 'function'
        ? config.searchableColumnIds()
        : (config.searchableColumnIds ?? []);
    const searchWhere = buildSearchWhere(search.value(), searchableColumnIds);
    const resolvedFilters = config.resolveFilter
      ? filters
          .value()
          .map(config.resolveFilter)
          .filter((f): f is ColumnFilter | CustomFieldFilter => f !== undefined)
      : filters.value();
    const filterWhere = buildFilterWhere(resolvedFilters);
    const userWhere =
      searchWhere && filterWhere
        ? { and: [searchWhere, filterWhere] }
        : (searchWhere ?? filterWhere);
    const constraintWhere = config.constraint?.() ?? undefined;
    const where =
      constraintWhere && userWhere
        ? { and: [constraintWhere, userWhere] }
        : (constraintWhere ?? userWhere);
    const relations = config.relations?.();
    const query: QueryStatement = { where, order, offset, limit, relations };
    // Constraint mirrors where+relations so the total reflects the filtered count.
    const constraint: QueryStatement | undefined =
      where || relations ? { where, relations } : undefined;
    return { query, constraint };
  }

  async function refetch(): Promise<void> {
    await tableData.refetch(buildFetchInput());
  }

  function resetPageIndex(): void {
    const current = pagination.state();
    pagination.set({ pageIndex: 0, pageSize: current.pageSize });
  }

  function setSearch(s: string): void {
    search.set(s);
    resetPageIndex();
    void refetch();
  }

  function setFilters(f: ColumnFilter[]): void {
    filters.set(f);
    resetPageIndex();
    void refetch();
  }

  function setSort(next: TableSortState | null): void {
    sort.set(next ? [{ id: next.id, desc: next.desc }] : []);
    resetPageIndex();
    void refetch();
  }

  function setPage(page: number): void {
    pagination.set({ pageIndex: page, pageSize: pagination.state().pageSize });
    void refetch();
  }

  function hydrate(next: TableWorkingState): void {
    search.set(next.search);
    sort.set(next.sort ? [{ id: next.sort.id, desc: next.sort.desc }] : []);
    pagination.set({ pageIndex: next.page, pageSize: next.size });
    filters.set(filtersFrom(next.filter));
  }

  const binding = useDataTable<T>({
    data: () => tableData.data().rows,
    columns: config.columns,
    totalRows: () => tableData.data().total,
    pageSize: config.defaultPageSize,
    manualSorting: true,
    manualPagination: true,
    getRowId: config.getRowId,
    enableRowSelection: config.enableRowSelection,
    sort,
    pagination,
    columnVisibility,
    columnOrder,
    columnPinning,
    selection,
    onSortingChange: () => {
      resetPageIndex();
      void refetch();
    },
    onPaginationChange: () => {
      void refetch();
    },
  });

  const state = computed<ServerTableState>(() => ({
    sorting: sort.state(),
    pagination: pagination.state(),
    columnFilters: filters.value(),
    search: search.value(),
  }));

  const workingState = computed<TableWorkingState>(() => {
    const currentSort = sort.state()[0];
    return {
      search: search.value(),
      sort: currentSort ? { id: currentSort.id, desc: currentSort.desc } : null,
      page: pagination.state().pageIndex,
      size: pagination.state().pageSize,
      filter: toFilterTree(filters.value()),
    };
  });

  return {
    ...binding,
    data: tableData.data,
    loading: tableData.loading,
    state,
    search,
    filters,
    workingState,
    refetch,
    seed: tableData.seed,
    setSearch,
    setFilters,
    setSort,
    setPage,
    hydrate,
  };
}
