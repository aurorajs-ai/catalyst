/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BOUNDED_CONTEXT_LIST_CONFIG } from '../../bounded-context';
import { getPermissionStandaloneColumns } from '../permission.columns';
import { PERMISSION_DETAIL_CONFIG } from './permission.detail-config';
import { PERMISSION_LIST_CONFIG } from './permission.list-config';
export const permissionListResolver: ResolveFn<{
  pagination: DataTableData<IamPermission>;
  boundedContextOptions: IamBoundedContext[];
}> = () => {
  const { queryPagination, paginationKey } = PERMISSION_LIST_CONFIG;
  const relations = getRelationsNode(getPermissionStandaloneColumns());
  const pagination$ = queryPaginate<IamPermission>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const boundedContextOptions$ = queryGet(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as IamBoundedContext[]));
  return forkJoin({ pagination: pagination$, boundedContextOptions: boundedContextOptions$ });
};

export const permissionNewResolver: ResolveFn<{
  boundedContextOptions: IamBoundedContext[];
}> = () => {
  const boundedContextOptions$ = queryGet(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as IamBoundedContext[]));
  return forkJoin({ boundedContextOptions: boundedContextOptions$ });
};

export const permissionDetailResolver: ResolveFn<
  {
    item: IamPermission | null;
    boundedContextOptions: IamBoundedContext[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PERMISSION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamPermission | null),
  );
  const boundedContextOptions$ = queryGet(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as IamBoundedContext[]));
  return forkJoin({ item: item$, boundedContextOptions: boundedContextOptions$ });
};
