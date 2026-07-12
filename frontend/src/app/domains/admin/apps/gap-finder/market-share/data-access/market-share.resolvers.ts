/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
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
import { type GapFinderCompany, type GapFinderMarketShare } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getMarketShareStandaloneColumns } from '../market-share.columns';
import { MARKET_SHARE_DETAIL_CONFIG } from './market-share.detail-config';
import { MARKET_SHARE_LIST_CONFIG } from './market-share.list-config';
export const marketShareListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderMarketShare>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = MARKET_SHARE_LIST_CONFIG;
  const relations = getRelationsNode(getMarketShareStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderMarketShare>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, companyOptions: companyOptions$ });
};

export const marketShareNewResolver: ResolveFn<{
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

export const marketShareDetailResolver: ResolveFn<
  {
    item: GapFinderMarketShare | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = MARKET_SHARE_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderMarketShare>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
