import type { ColumnPinningState } from '@tanstack/angular-table';
import type { ColumnLayout } from '../services/data-table-layout-store';

/**
 * The persisted layout keeps `left`/`right` (a stored contract: `sessionStorage` and saved views);
 * the engine pins to the logical `start`/`end` regions. These two functions are the only crossing.
 */
export function layoutPinningToEngine(pinning: ColumnLayout['columnPinning']): ColumnPinningState {
  return { start: [...(pinning.left ?? [])], end: [...(pinning.right ?? [])] };
}

export function enginePinningToLayout(
  pinning: Partial<ColumnPinningState>,
): Required<ColumnLayout['columnPinning']> {
  return { left: [...(pinning.start ?? [])], right: [...(pinning.end ?? [])] };
}
