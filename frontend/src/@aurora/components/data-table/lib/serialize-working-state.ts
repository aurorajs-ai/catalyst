import type { TableWorkingState } from '../types';
import { encodeFilterTree } from './filter-tree-codec';
import type { WorkingStateParams } from './parse-working-state';

export interface WorkingStateDefaults {
  readonly defaultPageSize: number;
}

/** Serializes only what differs from the defaults, so a pristine table has a clean URL. */
export function serializeWorkingState(
  state: TableWorkingState,
  defaults: WorkingStateDefaults,
): WorkingStateParams {
  const params: WorkingStateParams = {};

  if (state.search !== '') params.search = state.search;
  if (state.sort !== null) params.sort = `${state.sort.desc ? '-' : ''}${state.sort.id}`;
  if (state.page !== 0) params.page = String(state.page);
  if (state.size !== defaults.defaultPageSize) params.size = String(state.size);
  if (state.filter !== null) params.filter = encodeFilterTree(state.filter);

  return params;
}
