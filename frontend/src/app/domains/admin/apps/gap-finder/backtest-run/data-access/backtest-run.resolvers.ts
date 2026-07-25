/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderBacktestRun } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { BACKTEST_RUN_DETAIL_CONFIG } from './backtest-run.detail-config';
import { BACKTEST_RUN_LIST_CONFIG } from './backtest-run.list-config';
export const backtestRunListResolver: ResolveFn<DataTableData<GapFinderBacktestRun>> = () => {
  const { queryPagination, paginationKey } = BACKTEST_RUN_LIST_CONFIG;
  return queryPaginate<GapFinderBacktestRun>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const backtestRunNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const backtestRunDetailResolver: ResolveFn<GapFinderBacktestRun | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BACKTEST_RUN_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderBacktestRun | null),
  );
};
