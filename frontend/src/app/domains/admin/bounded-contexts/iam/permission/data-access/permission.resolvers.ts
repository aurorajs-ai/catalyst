/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BOUNDED_CONTEXT_LIST_CONFIG } from '../../bounded-context/data-access/bounded-context.list-config';
import { PERMISSION_DETAIL_CONFIG } from './permission.detail-config';
import { PERMISSION_LIST_CONFIG } from './permission.list-config';
export const permissionListResolver: ResolveFn<{
  pagination: DataTableData<IamPermission>;
  Options: IamBoundedContext[];
}> = () => {
  const { queryPagination, paginationKey, fields } = PERMISSION_LIST_CONFIG;
  const pagination$ = queryPaginate<IamPermission>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
  const Options$ = queryPaginate<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryPagination,
    BOUNDED_CONTEXT_LIST_CONFIG.paginationKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ pagination: pagination$, Options: Options$ });
};

export const permissionNewResolver: ResolveFn<{
  Options: IamBoundedContext[];
}> = () => {
  const Options$ = queryPaginate<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryPagination,
    BOUNDED_CONTEXT_LIST_CONFIG.paginationKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ Options: Options$ });
};

export const permissionDetailResolver: ResolveFn<
  {
    item: IamPermission | null;
    Options: IamBoundedContext[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PERMISSION_DETAIL_CONFIG;
  const item$ = queryFindById<IamPermission>(queryObject, objectKey, id, fields);
  const Options$ = queryPaginate<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryPagination,
    BOUNDED_CONTEXT_LIST_CONFIG.paginationKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ item: item$, Options: Options$ });
};
