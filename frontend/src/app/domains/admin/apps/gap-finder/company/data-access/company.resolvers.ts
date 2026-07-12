/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type GapFinderCompany } from '@src/src/app/aurora.types';
import { COMPANY_DETAIL_CONFIG } from './company.detail-config';
import { COMPANY_LIST_CONFIG } from './company.list-config';
export const companyListResolver: ResolveFn<DataTableData<GapFinderCompany>> = () => {
  const { queryPagination, paginationKey, fields } = COMPANY_LIST_CONFIG;
  return queryPaginate<GapFinderCompany>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const companyNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const companyDetailResolver: ResolveFn<GapFinderCompany | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = COMPANY_DETAIL_CONFIG;
  return queryFindById<GapFinderCompany>(queryObject, objectKey, id, fields);
};
