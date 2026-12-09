import { inject } from '@angular/core';
import type { ActivatedRouteSnapshot } from '@angular/router';
import { DataTableViewsStore } from '../services/data-table-views-store';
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
  /**
   * True for a new session (no params, no copy) in an application with a views store: the
   * binding resolves the account's active view before the first fetch.
   */
  readonly awaitsActiveView: boolean;
}

/**
 * Parses the entry of a route-owning list once, for the resolver: the query params when any
 * working-state param is present, otherwise the session copy of that table, otherwise (with a
 * views store) the defaults while the active view is awaited. Returns the parse with its issues;
 * it never shows UI (the component shows the notices after the route activates). MUST be called
 * from an injection context (a `ResolveFn` is one).
 */
export function resolveListWorkingState(
  route: ActivatedRouteSnapshot,
  options: ResolveListWorkingStateOptions,
): ResolvedWorkingState {
  const viewsAvailable = inject(DataTableViewsStore).available;
  const query = route.queryParamMap;
  const urlParams: WorkingStateParams = {};
  for (const key of OWNED_PARAM_KEYS) {
    const value = query.get(key);
    if (value !== null) urlParams[key] = value;
  }
  // `view` names the active view only when there are views: otherwise it stays inert and does not
  // count as an entry param.
  const view = query.get('view');
  if (viewsAvailable && view !== null) urlParams.view = view;

  const hasUrlParams = Object.keys(urlParams).length > 0;
  const copy = hasUrlParams ? null : readWorkingStateCopy(options.tableId);
  const params: WorkingStateParams = hasUrlParams ? urlParams : (copy ?? {});
  if (!viewsAvailable && view !== null) params.view = view;

  const awaitsActiveView = viewsAvailable && !hasUrlParams && copy === null;
  const parsed = parseWorkingState(params, options.metadata, options.valueRules);
  const skipFetch =
    awaitsActiveView ||
    parsed.filter === 'deferred' ||
    isSearchDeferred(options.metadata, parsed.state.search);
  return { ...parsed, skipFetch, awaitsActiveView };
}
