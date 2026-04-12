import { signal } from '@angular/core';
import {
  type ColumnFiltersState,
  type ColumnOrderState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Table,
  type VisibilityState,
  createAngularTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
} from '@tanstack/angular-table';
import { applySortHeaders } from '../lib/column-helpers';
import type { DataTableColumnDef } from '../types';

export interface DataTableConfig<T> {
  data: () => T[];
  columns: DataTableColumnDef<T>[];
  totalRows?: () => number;
  pageSize?: number;
  manualSorting?: boolean;
  manualPagination?: boolean;
  onSortingChange?: (sorting: SortingState) => void;
  onPaginationChange?: (pagination: PaginationState) => void;
}

export interface DataTableResult<T> {
  table: Table<T>;
  hidableColumns: () => ReturnType<Table<T>['getAllColumns']>;
}

export function useDataTable<T>(config: DataTableConfig<T>): DataTableResult<T> {
  const sorting = signal<SortingState>([]);
  const columnFilters = signal<ColumnFiltersState>([]);
  const columnVisibility = signal<VisibilityState>({});
  const columnOrder = signal<ColumnOrderState>([]);
  const rowSelection = signal<RowSelectionState>({});
  const pagination = signal<PaginationState>({
    pageSize: config.pageSize ?? 10,
    pageIndex: 0,
  });

  const columns = applySortHeaders(config.columns);

  const table = createAngularTable<T>(() => ({
    data: config.data(),
    columns,
    manualSorting: config.manualSorting ?? false,
    manualPagination: config.manualPagination ?? false,
    rowCount: config.totalRows?.() ?? undefined,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: config.manualPagination ? undefined : getPaginationRowModel(),
    getSortedRowModel: config.manualSorting ? undefined : getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: (updater) => {
      const next = updater instanceof Function ? updater(sorting()) : updater;
      sorting.set(next);
      config.onSortingChange?.(next);
    },
    onColumnFiltersChange: (updater) => {
      updater instanceof Function ? columnFilters.update(updater) : columnFilters.set(updater);
    },
    onColumnVisibilityChange: (updater) => {
      updater instanceof Function
        ? columnVisibility.update(updater)
        : columnVisibility.set(updater);
    },
    onColumnOrderChange: (updater) => {
      updater instanceof Function ? columnOrder.update(updater) : columnOrder.set(updater);
    },
    onRowSelectionChange: (updater) => {
      updater instanceof Function ? rowSelection.update(updater) : rowSelection.set(updater);
    },
    onPaginationChange: (updater) => {
      const next = updater instanceof Function ? updater(pagination()) : updater;
      pagination.set(next);
      config.onPaginationChange?.(next);
    },
    state: {
      sorting: sorting(),
      columnFilters: columnFilters(),
      columnVisibility: columnVisibility(),
      columnOrder: columnOrder(),
      rowSelection: rowSelection(),
      pagination: pagination(),
    },
  }));

  const hidableColumns = () => table.getAllColumns().filter((column) => column.getCanHide());

  return { table, hidableColumns };
}
