/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import {
  type GapFinderBacktestResult,
  type GapFinderBacktestRun,
  type GapFinderCompany,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BACKTEST_RUN_LIST_CONFIG } from '../../backtest-run';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getBacktestResultStandaloneColumns } from '../backtest-result.columns';
import { BACKTEST_RESULT_DETAIL_CONFIG } from './backtest-result.detail-config';
import { BACKTEST_RESULT_LIST_CONFIG } from './backtest-result.list-config';
export const backtestResultListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderBacktestResult>;
  backtestRunOptions: GapFinderBacktestRun[];
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey } = BACKTEST_RESULT_LIST_CONFIG;
  const relations = getRelationsNode(getBacktestResultStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderBacktestResult>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const backtestRunOptions$ = queryGet(
    BACKTEST_RUN_LIST_CONFIG.queryGet,
    BACKTEST_RUN_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as GapFinderBacktestRun[]));
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({
    pagination: pagination$,
    backtestRunOptions: backtestRunOptions$,
    companyOptions: companyOptions$,
  });
};

export const backtestResultNewResolver: ResolveFn<{
  backtestRunOptions: GapFinderBacktestRun[];
  companyOptions: GapFinderCompany[];
}> = () => {
  const backtestRunOptions$ = queryGet(
    BACKTEST_RUN_LIST_CONFIG.queryGet,
    BACKTEST_RUN_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as GapFinderBacktestRun[]));
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ backtestRunOptions: backtestRunOptions$, companyOptions: companyOptions$ });
};

export const backtestResultDetailResolver: ResolveFn<
  {
    item: GapFinderBacktestResult | null;
    backtestRunOptions: GapFinderBacktestRun[];
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BACKTEST_RESULT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderBacktestResult | null),
  );
  const backtestRunOptions$ = queryGet(
    BACKTEST_RUN_LIST_CONFIG.queryGet,
    BACKTEST_RUN_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as GapFinderBacktestRun[]));
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({
    item: item$,
    backtestRunOptions: backtestRunOptions$,
    companyOptions: companyOptions$,
  });
};
