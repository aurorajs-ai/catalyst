/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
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
import { type GapFinderAnnualFinancial, type GapFinderCompany } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../company';
import { getAnnualFinancialStandaloneColumns } from '../annual-financial.columns';
import { ANNUAL_FINANCIAL_DETAIL_CONFIG } from './annual-financial.detail-config';
import { ANNUAL_FINANCIAL_LIST_CONFIG } from './annual-financial.list-config';
export const annualFinancialListResolver: ResolveFn<{
  pagination: DataTableData<GapFinderAnnualFinancial>;
  companyOptions: GapFinderCompany[];
}> = () => {
  const { queryPagination, paginationKey, fields } = ANNUAL_FINANCIAL_LIST_CONFIG;
  const relations = getRelationsNode(getAnnualFinancialStandaloneColumns());
  const pagination$ = queryPaginate<GapFinderAnnualFinancial>(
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

export const annualFinancialNewResolver: ResolveFn<{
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

export const annualFinancialDetailResolver: ResolveFn<
  {
    item: GapFinderAnnualFinancial | null;
    companyOptions: GapFinderCompany[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = ANNUAL_FINANCIAL_DETAIL_CONFIG;
  const item$ = queryFindById<GapFinderAnnualFinancial>(queryObject, objectKey, id, fields);
  const companyOptions$ = queryGet<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryGet,
    COMPANY_LIST_CONFIG.getKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, companyOptions: companyOptions$ });
};
