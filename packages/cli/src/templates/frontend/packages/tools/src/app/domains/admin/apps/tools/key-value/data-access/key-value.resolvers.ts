/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsKeyValue } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { KEY_VALUE_DETAIL_CONFIG } from './key-value.detail-config';
import { KEY_VALUE_LIST_CONFIG } from './key-value.list-config';
export const keyValueListResolver: ResolveFn<DataTableData<ToolsKeyValue>> = () => {
  const { queryPagination, paginationKey } = KEY_VALUE_LIST_CONFIG;
  return queryPaginate<ToolsKeyValue>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const keyValueNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const keyValueDetailResolver: ResolveFn<ToolsKeyValue | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = KEY_VALUE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsKeyValue | null),
  );
};
