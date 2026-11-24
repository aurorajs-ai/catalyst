/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsMigration } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { MIGRATION_DETAIL_CONFIG } from './migration.detail-config';
import { MIGRATION_LIST_CONFIG } from './migration.list-config';
export const migrationListResolver: ResolveFn<DataTableData<ToolsMigration>> = () => {
  const { queryPagination, paginationKey } = MIGRATION_LIST_CONFIG;
  return queryPaginate<ToolsMigration>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const migrationNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const migrationDetailResolver: ResolveFn<ToolsMigration | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = MIGRATION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsMigration | null),
  );
};
