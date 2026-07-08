/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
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
import { type GapFinderCompany, type GapFinderTickerHistory } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getTickerHistoryStandaloneColumns } from '../ticker-history.columns';
import { TICKER_HISTORY_DETAIL_CONFIG } from './ticker-history.detail-config';
import { TICKER_HISTORY_LIST_CONFIG } from './ticker-history.list-config';
export const tickerHistoryListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderTickerHistory>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = TICKER_HISTORY_LIST_CONFIG;
  const relations = getRelationsNode(getTickerHistoryStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderTickerHistory>(
    queryPagination,
    paginationKey,
    fields,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, companyOptions: companyOptions$ });
};

export const tickerHistoryNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
}> = () => {
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ companyOptions: companyOptions$ });
};

export const tickerHistoryDetailResolver: ResolveFn<
  {
    item: GapFinderTickerHistory | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = TICKER_HISTORY_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderTickerHistory>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
