import { signal, type Signal } from '@angular/core';
import type { ColumnPinningState } from '@tanstack/angular-table';

export interface TableColumnPinningAtom {
  readonly state: Signal<ColumnPinningState>;
  set(s: ColumnPinningState): void;
}

/**
 * Atom: column pinning. Single responsibility — owns a `ColumnPinningState`
 * signal (`{ start: string[]; end: string[] }`, the engine's logical
 * regions: left and right in a left-to-right layout). Used by `useDataTable`
 * to power the engine's column pinning feature, which guarantees that pinned
 * columns form a contiguous group on the chosen edge and exposes
 * pre-calculated cumulative offsets via `column.getStart('start')` /
 * `column.getAfter('end')`.
 */
export function useTableColumnPinning(
  initial: ColumnPinningState = { start: [], end: [] },
): TableColumnPinningAtom {
  const state = signal(initial);
  return {
    state: state.asReadonly(),
    set: (s: ColumnPinningState) => state.set(s),
  };
}
