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
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getAnalystEstimateStandaloneColumns } from '../analyst-estimate.columns';
import { ANALYST_ESTIMATE_DETAIL_CONFIG } from './analyst-estimate.detail-config';
import { ANALYST_ESTIMATE_LIST_CONFIG } from './analyst-estimate.list-config';
export const analystEstimateListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderAnalystEstimate>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = ANALYST_ESTIMATE_LIST_CONFIG;
  const relations = getRelationsNode(getAnalystEstimateStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderAnalystEstimate>(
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

export const analystEstimateNewResolver: ResolveFn<{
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

export const analystEstimateDetailResolver: ResolveFn<
  {
    item: GapFinderAnalystEstimate | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = ANALYST_ESTIMATE_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderAnalystEstimate>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
