import type { ActivatedRouteSnapshot } from '@angular/router';
import { readWorkingStateCopy } from '../services/working-state-storage';
import type { TableId } from '../types';
import {
  isSearchDeferred,
  parseWorkingState,
  type ValueRules,
  type WorkingStateMetadata,
  type WorkingStateParams,
  type WorkingStateParseResult,
} from './parse-working-state';

const OWNED_PARAM_KEYS = ['search', 'sort', 'page', 'size', 'filter'] as const;

export interface ResolveListWorkingStateOptions {
  readonly tableId: TableId;
  readonly metadata: WorkingStateMetadata;
  readonly valueRules?: ValueRules;
}

export interface ResolvedWorkingState extends WorkingStateParseResult {
  /** True when the first fetch must wait (deferred filter or search): the component fetches once it resolves. */
  readonly skipFetch: boolean;
}

/**
 * Parses the entry of a route-owning list once, for the resolver: the query params when any
 * working-state param is present, otherwise the stored copy of that table. Returns the parse with
 * its issues; it never shows UI (the component shows the notices after the route activates).
 */
export function resolveListWorkingState(
  route: ActivatedRouteSnapshot,
  options: ResolveListWorkingStateOptions,
): ResolvedWorkingState {
  const query = route.queryParamMap;
  const urlParams: WorkingStateParams = {};
  for (const key of OWNED_PARAM_KEYS) {
    const value = query.get(key);
    if (value !== null) urlParams[key] = value;
  }

  const hasUrlParams = Object.keys(urlParams).length > 0;
  const params: WorkingStateParams = hasUrlParams
    ? urlParams
    : (readWorkingStateCopy(options.tableId) ?? {});
  const view = query.get('view');
  if (view !== null) params.view = view;

  const parsed = parseWorkingState(params, options.metadata, options.valueRules);
  const skipFetch =
    parsed.filter === 'deferred' || isSearchDeferred(options.metadata, parsed.state.search);
  return { ...parsed, skipFetch };
}
