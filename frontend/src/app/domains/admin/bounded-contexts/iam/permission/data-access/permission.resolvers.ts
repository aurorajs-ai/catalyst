/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationIncludes,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { BOUNDED_CONTEXT_LIST_CONFIG } from '../../bounded-context';
import { getPermissionStandaloneColumns } from '../permission.columns';
import { PERMISSION_DETAIL_CONFIG } from './permission.detail-config';
import { PERMISSION_LIST_CONFIG } from './permission.list-config';
export const permissionListResolver: ResolveFn<{
  pagination: DataTableData<IamPermission>;
  boundedContextOptions: IamBoundedContext[];
}> = () => {
  const { queryPagination, paginationKey, fields } = PERMISSION_LIST_CONFIG;
  const include = getRelationIncludes(getPermissionStandaloneColumns());
  const pagination$ = queryPaginate<IamPermission>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      include: include.length > 0 ? include : undefined,
    },
  });
  const boundedContextOptions$ = queryGet<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ pagination: pagination$, boundedContextOptions: boundedContextOptions$ });
};

export const permissionNewResolver: ResolveFn<{
  boundedContextOptions: IamBoundedContext[];
}> = () => {
  const boundedContextOptions$ = queryGet<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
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
  const { queryObject, objectKey, fields } = PERMISSION_DETAIL_CONFIG;
  const item$ = queryFindById<IamPermission>(queryObject, objectKey, id, fields);
  const boundedContextOptions$ = queryGet<IamBoundedContext>(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    BOUNDED_CONTEXT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ item: item$, boundedContextOptions: boundedContextOptions$ });
};
