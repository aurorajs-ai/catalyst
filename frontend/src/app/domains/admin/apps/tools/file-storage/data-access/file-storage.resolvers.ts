/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { FILE_STORAGE_DETAIL_CONFIG } from './file-storage.detail-config';
import { FILE_STORAGE_LIST_CONFIG } from './file-storage.list-config';
export const fileStorageListResolver: ResolveFn<DataTableData<ToolsFileStorage>> = () => {
  const { queryPagination, paginationKey } = FILE_STORAGE_LIST_CONFIG;
  return queryPaginate<ToolsFileStorage>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const fileStorageNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const fileStorageDetailResolver: ResolveFn<ToolsFileStorage | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = FILE_STORAGE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsFileStorage | null),
  );
};
