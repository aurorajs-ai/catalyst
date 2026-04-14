/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  useGraphqlFindById,
  useGraphqlPaginate,
  type DataTableData,
} from '@aurora';
import { type IamPermission } from '@src/src/app/aurora.types';
import { fields, findByIdQuery, paginationQuery } from './permission.graphql';

export const permissionListResolver: ResolveFn<DataTableData<IamPermission>> = () => {
  return useGraphqlPaginate<IamPermission>(paginationQuery, 'pagination', fields).paginate({
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const permissionNewResolver: ResolveFn<boolean> = () => {
  // placeholder for pre-loading relations, enums, or other data needed to create a permission
  return true;
};

export const permissionDetailResolver: ResolveFn<IamPermission | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  return useGraphqlFindById<IamPermission>(findByIdQuery, 'object', fields).findById(id);
};
