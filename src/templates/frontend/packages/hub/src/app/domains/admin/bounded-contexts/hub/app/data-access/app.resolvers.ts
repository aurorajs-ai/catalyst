/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationIncludes,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type HubApp } from '@src/src/app/aurora.types';
import { getAppStandaloneColumns } from '../app.columns';
import { APP_DETAIL_CONFIG } from './app.detail-config';
import { APP_LIST_CONFIG } from './app.list-config';
export const appListResolver: ResolveFn<DataTableData<HubApp>> = () => {
  const { queryPagination, paginationKey, fields } = APP_LIST_CONFIG;
  const include = getRelationIncludes(getAppStandaloneColumns());
  return queryPaginate<HubApp>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      include: include.length > 0 ? include : undefined,
    },
  });
};

export const appNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const appDetailResolver: ResolveFn<HubApp | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = APP_DETAIL_CONFIG;
  return queryFindById<HubApp>(queryObject, objectKey, id, fields);
};
