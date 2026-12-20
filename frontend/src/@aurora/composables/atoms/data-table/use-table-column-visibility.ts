import { signal, type Signal } from '@angular/core';
import type { ColumnVisibilityState } from '@tanstack/angular-table';

export interface TableColumnVisibilityAtom {
  readonly state: Signal<ColumnVisibilityState>;
  set(s: ColumnVisibilityState): void;
}

/**
 * Atom: column visibility. Single responsibility — owns a `ColumnVisibilityState`
 * signal. Persistence-by-gridId is delegated to a separate wrapper
 * composable (not part of this atom) to keep the responsibility unitary.
 */
export function useTableColumnVisibility(
  initial: ColumnVisibilityState = {},
): TableColumnVisibilityAtom {
  const state = signal(initial);
  return {
    state: state.asReadonly(),
    set: (s: ColumnVisibilityState) => state.set(s),
  };
}
