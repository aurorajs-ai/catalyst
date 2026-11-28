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

export const StickySide = {
  LEFT: 'left',
  RIGHT: 'right',
} as const;

export type StickySide = ValueOf<typeof StickySide>;

export const ColumnAlign = {
  LEFT: 'left',
  RIGHT: 'right',
} as const;

export type ColumnAlign = ValueOf<typeof ColumnAlign>;

/**
 * The seven supported custom-field data types (`tools` BC's
 * `custom_field_definition.type` enum, lowercased for frontend use). Drives
 * which typed value column (`valueText`/`valueNumber`/`valueDate`/
 * `valueBoolean`/`valueOptionId`/`valueOptionIds`) a synthetic column's
 * `where` fragment targets (design.md D4). `encrypted` (add-encrypted-custom-field-type) has
 * NO typed value column of its own here on purpose: the API never returns the stored value, so
 * it never reaches a synthetic list column, a filter or a search predicate.
 */
export type CustomFieldValueType =
  'text' | 'number' | 'date' | 'boolean' | 'select' | 'multiselect' | 'encrypted';

/**
 * Marks a column as SYNTHETIC — merged in at runtime from an active
 * `custom_field_definition` rather than declared statically by the
 * generator. Used by `mergeCustomFieldColumns` to tag the columns it
 * produces; `buildSearchWhere`/`buildFilterWhere` do NOT read this field
 * directly (they take their own dedicated descriptor types), but consumers
 * building those descriptors from a merged column list read it to recover
 * the `definitionId`/`type` pairing.
 */
export interface ColumnCustomField {
  readonly definitionId: string;
  readonly type: CustomFieldValueType;
}

/**
 * Recursive descriptor of a column's association chain — the DECLARATION
 * shape at the column-definition site. `getRelationsNode` translates a list
 * of these into the Aurora Query DSL `relations` node for the paginate
 * query. For deep chains (e.g. token → account → user), nest:
 *
 *   { association: 'account', include: [{ association: 'user' }] }
 *   // → relations node: { account: { relations: { user: true } } }
 *
 * The `association` strings MUST match the relation names the backend
 * schema declares (the DSL whitelist validator rejects unknown relations).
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
   * Used by `getRelationsNode` to derive the merged Aurora Query DSL
   * `relations` node for the paginate query; `where` predicates on the
   * relation nest recursively (`{ a: { b: { c: <cond> } } }`) and `order`
   * entries keep the dot-path in `field`.
   */
  readonly relation?: ColumnRelation;
  /**
   * Anchors the column to the left or right edge of the scroll wrapper so it
   * stays visible while non-sticky columns scroll horizontally. Multiple
   * sticky columns on the same edge stack with cumulative offsets computed
   * from their `getSize()` values. Sticky columns SHOULD be rigid (declare
   * only `size`, no `minSize`) so the offsets remain accurate when the
   * viewport is narrower than the table's `min-width`.
   */
  readonly sticky?: StickySide;
  /**
   * Single knob that right-aligns both the column header and its string data
   * cells. Only `'right'` produces a `text-right` class; `'left'` (and absent)
   * is the default and adds no class. Component-rendered cells (selection,
   * actions, boolean) self-manage their own layout and are unaffected by this
   * field — they have no inner content `<div>` and carry no `align`.
   * `meta.headerAlign` remains a low-level header-only override for the rare
   * case where header and cell alignment should differ.
   */
  readonly align?: ColumnAlign;
  /**
   * Present only on SYNTHETIC columns produced by `mergeCustomFieldColumns`
   * (design.md D4). Absent on every statically generated column — a plain
   * marker, not consumed by `buildSearchWhere`/`buildFilterWhere` directly.
   */
  readonly customField?: ColumnCustomField;
  /**
   * Declares the column's cell value as a NUMBER for the CSV/XLS export
   * generator (`generateExportCsv` in `use-table-export.ts`). NEVER inferred
   * from the runtime value — a text code that happens to look numeric (e.g.
   * `'00123'`) must stay text, so only the caller's declaration decides.
   * Absent/false keeps the historical quoted-text export cell.
   */
  readonly numeric?: boolean;
};

/**
 * TanStack Table merges every `columnDef` with internal defaults
 * (`size: 150`, `minSize: 20`, `maxSize: Number.MAX_SAFE_INTEGER`). That means
 * `colDef.minSize` is NEVER `undefined` at runtime — it is always at least
 * `20`. To distinguish "developer-declared minSize" from "TanStack default",
 * the helpers in this module treat `minSize > TANSTACK_DEFAULT_MIN_SIZE` as
 * an explicit declaration. No real-world elastic column would declare a
 * minimum of `20px` (it is too small to be meaningful), so the threshold is
 * safe.
 */
export const TANSTACK_DEFAULT_MIN_SIZE = 20;

/**
 * Distinguishes rigid from elastic columns. A column is **elastic** when it
 * declares both `size` (preferred width) and `minSize` (minimum width before
 * truncation kicks in) with `minSize` strictly less than `size` AND greater
 * than the TanStack default. Elastic columns absorb surplus space when the
 * viewport is wider than the sum of column sizes, and shrink down to
 * `minSize` (with `truncate` + native tooltip) when horizontal scroll is
 * required. Columns that only declare `size` (or whose `minSize` is the
 * TanStack default) are **rigid**: they keep their width regardless of
 * available space.
 */
export function isElasticColumn<T>(colDef: DataTableColumnDef<T>): boolean {
  const size = colDef.size ?? 150;
  const minSize = colDef.minSize ?? TANSTACK_DEFAULT_MIN_SIZE;
  return minSize > TANSTACK_DEFAULT_MIN_SIZE && minSize < size;
}

/**
 * A column is **rigid** when it declares `size` and either doesn't declare
 * `minSize` or declares it as the TanStack default (`20`). Rigid columns
 * receive triple-locked width (`width` = `min-width` = `max-width` = `size`)
 * to prevent `table-layout: fixed` from rescaling them.
 */
export function isRigidColumn<T>(colDef: DataTableColumnDef<T>): boolean {
  if (colDef.size === undefined) return false;
  const minSize = colDef.minSize ?? TANSTACK_DEFAULT_MIN_SIZE;
  return minSize <= TANSTACK_DEFAULT_MIN_SIZE;
}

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
  /**
   * Declares the column as NUMERIC for the CSV/XLS export generator — see
   * `DataTableColumnDef.numeric` for the full contract. Never inferred from
   * the value; absent/false keeps the historical quoted-text export cell.
   */
  numeric?: boolean;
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

/**
 * Stable identity of a data table: `<bc>.<module>.<variant>[.<dataKey>]`, camelCase like the
 * permission names. The optional fourth segment is a key taken from data (never from the URL).
 */
export type TableId = `${string}.${string}.${string}` | `${string}.${string}.${string}.${string}`;

/**
 * Filter UI-intent operators. The single vocabulary shared by the filter UI and the working-state
 * parser; `buildFilterWhere` translates them to Query DSL operators.
 */
export const FILTER_OPERATORS = [
  'contains',
  'equals',
  'startsWith',
  'endsWith',
  'greaterThan',
  'lessThan',
] as const;

export type FilterOperator = (typeof FILTER_OPERATORS)[number];

export const DEFAULT_PAGE_SIZE_OPTIONS: readonly number[] = [5, 10, 20, 10000];

export interface FilterLeaf {
  readonly c: string;
  readonly o: string;
  readonly v: string;
}

export interface FilterAndGroup {
  readonly and: readonly FilterNode[];
}

export interface FilterOrGroup {
  readonly or: readonly FilterNode[];
}

export type FilterGroup = FilterAndGroup | FilterOrGroup;

export type FilterNode = FilterGroup | FilterLeaf;

/** The root of a serialized filter is always a group. */
export type FilterTree = FilterGroup;

export interface TableSortState {
  readonly id: string;
  readonly desc: boolean;
}

/** Serializable working state of a list (what the URL and the stored copy carry). */
export interface TableWorkingState {
  readonly search: string;
  readonly sort: TableSortState | null;
  readonly page: number;
  readonly size: number;
  readonly filter: FilterTree | null;
}
