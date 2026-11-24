/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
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
import { map } from 'rxjs';
import { COUNTRY_DETAIL_CONFIG } from './country.detail-config';
import { COUNTRY_LIST_CONFIG } from './country.list-config';
export const countryListResolver: ResolveFn<DataTableData<CommonCountry>> = () => {
  const { queryPagination, paginationKey } = COUNTRY_LIST_CONFIG;
  return queryPaginate<CommonCountry>(queryPagination, paginationKey, {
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
    const { queryObject, objectKey } = COUNTRY_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
    }).pipe(map((item) => (item ?? null) as CommonCountry | null));
  }
  return true;
};

export const countryDetailResolver: ResolveFn<CommonCountry | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = COUNTRY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  }).pipe(map((item) => (item ?? null) as CommonCountry | null));
};
