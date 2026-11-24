/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamRole } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { ROLE_DETAIL_CONFIG } from './role.detail-config';
import { ROLE_LIST_CONFIG } from './role.list-config';
export const roleListResolver: ResolveFn<DataTableData<IamRole>> = () => {
  const { queryPagination, paginationKey } = ROLE_LIST_CONFIG;
  return queryPaginate<IamRole>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const roleNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const roleDetailResolver: ResolveFn<IamRole | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ROLE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamRole | null),
  );
};
