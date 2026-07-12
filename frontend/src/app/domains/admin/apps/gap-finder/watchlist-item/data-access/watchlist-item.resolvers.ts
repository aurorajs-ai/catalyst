/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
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
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderWatchlistItem,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { DECISION_LIST_CONFIG } from '../../decision';
import { getWatchlistItemStandaloneColumns } from '../watchlist-item.columns';
import { WATCHLIST_ITEM_DETAIL_CONFIG } from './watchlist-item.detail-config';
import { WATCHLIST_ITEM_LIST_CONFIG } from './watchlist-item.list-config';
export const watchlistItemListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderWatchlistItem>;
  companyOptions: GapFinderCompany[];
  decisionOptions: GapFinderDecision[];
}> = () => {
  const { queryPagination, paginationKey, fields } = WATCHLIST_ITEM_LIST_CONFIG;
  const relations = getRelationsNode(getWatchlistItemStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderWatchlistItem>(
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
  const decisionOptions$ = queryGet<GapFinderDecision>(
    DECISION_LIST_CONFIG.queryGet,
    DECISION_LIST_CONFIG.getKey,
    DECISION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    companyOptions: companyOptions$,
    decisionOptions: decisionOptions$,
  });
};

export const watchlistItemNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
  decisionOptions: GapFinderDecision[];
}> = () => {
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const decisionOptions$ = queryGet<GapFinderDecision>(
    DECISION_LIST_CONFIG.queryGet,
    DECISION_LIST_CONFIG.getKey,
    DECISION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ companyOptions: companyOptions$, decisionOptions: decisionOptions$ });
};

export const watchlistItemDetailResolver: ResolveFn<
  {
    item: GapFinderWatchlistItem | null;
    companyOptions: GapFinderCompany[];
    decisionOptions: GapFinderDecision[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = WATCHLIST_ITEM_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderWatchlistItem>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const decisionOptions$ = queryGet<GapFinderDecision>(
    DECISION_LIST_CONFIG.queryGet,
    DECISION_LIST_CONFIG.getKey,
    DECISION_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    item: item$,
    companyOptions: companyOptions$,
    decisionOptions: decisionOptions$,
  });
};
