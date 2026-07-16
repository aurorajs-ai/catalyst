/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type CommonCountry } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { COUNTRY_DETAIL_CONFIG } from './country.detail-config';
import { COUNTRY_LIST_CONFIG } from './country.list-config';
export const countryListResolver: ResolveFn<DataTableData<CommonCountry>> = () => {
  const { queryPagination, paginationKey, fields } = COUNTRY_LIST_CONFIG;
  return queryPaginate<CommonCountry>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const countryNewResolver: ResolveFn<CommonCountry | null | boolean> = (route) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey, fields } = COUNTRY_DETAIL_CONFIG;
    return queryFindById<CommonCountry>(queryObject, objectKey, id, fields, {
      headers: { 'Content-Language': environment.lang.base },
    });
  }
  return true;
};

export const countryDetailResolver: ResolveFn<CommonCountry | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey, fields } = COUNTRY_DETAIL_CONFIG;
  return queryFindById<CommonCountry>(queryObject, objectKey, id, fields, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  });
};
