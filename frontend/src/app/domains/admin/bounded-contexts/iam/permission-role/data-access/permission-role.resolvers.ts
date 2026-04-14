/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  useGraphqlFindById,
  useGraphqlPaginate,
  type DataTableData,
} from '@aurora';
import { type IamPermissionRole } from '@src/src/app/aurora.types';
import { fields, findByIdQuery, paginationQuery } from './permission-role.graphql';

export const permissionRoleListResolver: ResolveFn<DataTableData<IamPermissionRole>> = () => {
  return useGraphqlPaginate<IamPermissionRole>(paginationQuery, 'pagination', fields).paginate({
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
  return useGraphqlFindById<IamPermissionRole>(findByIdQuery, 'object', fields).findById(id);
};
