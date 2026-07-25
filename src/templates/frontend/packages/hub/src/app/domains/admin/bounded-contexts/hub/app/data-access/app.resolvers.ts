/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type HubApp } from '@src/src/app/aurora.types';
import { getAppStandaloneColumns } from '../app.columns';
import { APP_DETAIL_CONFIG } from './app.detail-config';
import { APP_LIST_CONFIG } from './app.list-config';
export const appListResolver: ResolveFn<DataTableData<HubApp>> = () => {
  const { queryPagination, paginationKey } = APP_LIST_CONFIG;
  const relations = getRelationsNode(getAppStandaloneColumns());
  return queryPaginate<HubApp>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const appNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const appDetailResolver: ResolveFn<HubApp | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = APP_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id);
};
