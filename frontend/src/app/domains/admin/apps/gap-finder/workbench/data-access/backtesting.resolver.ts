/**
 * Pre-loads the backtest-runs the V9 Backtesting view compares (design.md Decision 4 — "Acceso,
 * por capa"). Uses a FETCHER (`queryPaginate`), never a composable — resolvers have no lifecycle
 * for signals (catalyst-data-layer skill, "Resolver pattern"). Reuses the GENERATED
 * `BACKTEST_RUN_LIST_CONFIG` via the `backtest-run` module barrel (HR-BARRELS-001) — its `fields`
 * constant already requests `params`, which is where `report` lives.
 */
import { type ResolveFn } from '@angular/router';
import { buildSortOrder, queryPaginate, type DataTableData, type FetchVariables } from '@aurora';
import { type GapFinderBacktestRun } from '@src/src/app/aurora.types';
import { BACKTEST_RUN_LIST_CONFIG } from '../../backtest-run';

/**
 * The view compares engine versions across runs (engine-version-table) rather than paginating a
 * row-by-row list, so it fetches a generous batch up front instead of the CRUD's
 * `DEFAULT_PAGE_SIZE` (10) — history is expected to stay in the low hundreds of runs.
 */
export const BACKTEST_RUN_FETCH_LIMIT = 100;

/** Shared query shape between the resolver's pre-load and the page's `retry()` re-fetch. */
export function buildBacktestRunsQueryVariables(): FetchVariables {
  return {
    query: {
      offset: 0,
      limit: BACKTEST_RUN_FETCH_LIMIT,
      order: buildSortOrder([{ id: 'startedAt', desc: true }]),
    },
  };
}

export const backtestingResolver: ResolveFn<DataTableData<GapFinderBacktestRun>> = () => {
  const { queryPagination, paginationKey, fields } = BACKTEST_RUN_LIST_CONFIG;
  return queryPaginate<GapFinderBacktestRun>(
    queryPagination,
    paginationKey,
    fields,
    buildBacktestRunsQueryVariables(),
  );
};
