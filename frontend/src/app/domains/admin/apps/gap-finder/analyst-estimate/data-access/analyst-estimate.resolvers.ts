/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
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
import { type GapFinderAnalystEstimate, type GapFinderCompany } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getAnalystEstimateStandaloneColumns } from '../analyst-estimate.columns';
import { ANALYST_ESTIMATE_DETAIL_CONFIG } from './analyst-estimate.detail-config';
import { ANALYST_ESTIMATE_LIST_CONFIG } from './analyst-estimate.list-config';
export const analystEstimateListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderAnalystEstimate>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey } = ANALYST_ESTIMATE_LIST_CONFIG;
  const relations = getRelationsNode(getAnalystEstimateStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderAnalystEstimate>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ pagination: pagination$, companyOptions: companyOptions$ });
};

export const analystEstimateNewResolver: ResolveFn<{
  companyOptions: GapFinderCompany[];
}> = () => {
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ companyOptions: companyOptions$ });
};

export const analystEstimateDetailResolver: ResolveFn<
  {
    item: GapFinderAnalystEstimate | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ANALYST_ESTIMATE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as GapFinderAnalystEstimate | null),
  );
  const companyOptions$ = queryGet(COMPANY_LIST_CONFIG.queryGet, COMPANY_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as GapFinderCompany[]));
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
