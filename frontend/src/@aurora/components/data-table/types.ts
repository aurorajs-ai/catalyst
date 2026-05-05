import type { ColumnDef, PaginationState, SortingState } from '@tanstack/angular-table';
import type { ValueOf } from '../../types';

export const DEFAULT_PAGE_SIZE = 10;

export const ColumnDataType = {
  ACTIONS: 'ACTIONS',
  ARRAY: 'ARRAY',
  BOOLEAN: 'BOOLEAN',
  CHECKBOX: 'CHECKBOX',
  DATE: 'DATE',
  DRAG_AND_DROP: 'DRAG_AND_DROP',
  ENUM: 'ENUM',
  JSONB: 'JSONB',
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  TIMESTAMP: 'TIMESTAMP',
  TRANSLATIONS_MENU: 'TRANSLATIONS_MENU',
  UUID: 'UUID',
} as const;

export type ColumnDataType = ValueOf<typeof ColumnDataType>;

/**
 * Recursive descriptor of a column's association chain. Mirrors the shape of
 * Sequelize's `include` so a list of `ColumnRelation` can be passed straight
 * to a paginate query. For deep chains (e.g. token → account → user), nest:
 *
 *   { association: 'account', include: [{ association: 'user' }] }
 *
 * The `association` strings MUST match the Sequelize association names on
 * the backend model.
 */
export interface ColumnRelation {
  association: string;
  include?: ColumnRelation[];
}

export type DataTableColumnDef<T> = ColumnDef<T> & {
  readonly label?: string | (() => string);
  readonly sortable?: boolean;
  readonly filterable?: boolean;
  readonly exportable?: boolean;
  readonly searchable?: boolean;
  /**
   * Marks the column as referencing a field from an associated entity (e.g.
   * `'boundedContext.name'` for one hop, `'account.user.name'` for two).
   * Used by `getRelationIncludes` to derive a merged `include` tree for the
   * paginate query — required for Sequelize to resolve `$a.b.c$` predicates
   * and `[a, b, c, dir]` order entries.
   */
  readonly relation?: ColumnRelation;
};

export interface DataTableData<T = any> {
  // The total number of records filtered.
  count: number;

  // The total number of records that are available.
  total: number;

  // The data that will be rendered by the Grid as an array.
  rows: T[];
}

export interface LabeledColumn {
  key: string;
  label: string;
}

export interface ColumnFilter {
  column: string;
  columnLabel: string;
  operator: string;
  value: string;
}

/**
 * Aggregated state of a server-paginated table (sort + pagination + filters +
 * search). The preset `usePaginatedDataTable` exposes this shape so a host
 * can persist it or react to it without coupling to internal atom signals.
 */
export interface ServerTableState {
  readonly sorting: SortingState;
  readonly pagination: PaginationState;
  readonly columnFilters: ColumnFilter[];
  readonly search: string;
}
