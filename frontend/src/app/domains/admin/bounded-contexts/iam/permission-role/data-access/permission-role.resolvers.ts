/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamPermissionRole } from '@src/src/app/aurora.types';
import { PERMISSION_ROLE_DETAIL_CONFIG } from './permission-role.detail-config';
import { PERMISSION_ROLE_LIST_CONFIG } from './permission-role.list-config';
export const permissionRoleListResolver: ResolveFn<DataTableData<IamPermissionRole>> = () => {
  const { queryPagination, paginationKey, fields } = PERMISSION_ROLE_LIST_CONFIG;
  return queryPaginate<IamPermissionRole>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const permissionRoleNewResolver: ResolveFn<boolean> = () => {
  // placeholder for pre-loading relations, enums, or other data needed to create a permission-role
  return true;
};

export const permissionRoleDetailResolver: ResolveFn<IamPermissionRole | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PERMISSION_ROLE_DETAIL_CONFIG;
  return queryFindById<IamPermissionRole>(queryObject, objectKey, id, fields);
};
