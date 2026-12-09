import { signal, type Signal } from '@angular/core';
import type { FilterTree } from '../../../components/data-table/types';

export interface TableFiltersAtom {
  readonly value: Signal<FilterTree | null>;
  set(tree: FilterTree | null): void;
}

/**
 * Atom: column filters. Single responsibility — owns the `FilterTree` (or `null` for no filter)
 * that the compiler (`buildFilterWhere`) turns into a `where` and the URL serializes as is.
 */
export function useTableFilters(initialValue: FilterTree | null = null): TableFiltersAtom {
  const value = signal(initialValue);
  return {
    value: value.asReadonly(),
    set: (tree: FilterTree | null) => value.set(tree),
  };
}
