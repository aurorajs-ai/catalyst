/**
 * Canonical option shape for selector-style components (async-select-search and
 * future select-like primitives). Entities rendered in grid components use
 * `DataTableColumnDef<T>` from `./data-table/types` instead.
 */
export interface Option<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
}
