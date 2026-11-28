/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { BOUNDED_CONTEXT_LIST_CONFIG } from '../../bounded-context';
import { getPermissionStandaloneColumns } from '../permission.columns';
import { PERMISSION_DETAIL_CONFIG } from './permission.detail-config';
import { PERMISSION_LIST_CONFIG } from './permission.list-config';
export const permissionListResolver: ResolveFn<{
  pagination: DataTableData<IamPermission> | undefined;
  workingState: ResolvedWorkingState;
  boundedContextOptions: IamBoundedContext[];
}> = (route) => {
  const { queryPagination, paginationKey } = PERMISSION_LIST_CONFIG;
  const columns = getPermissionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'iam.permission.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<IamPermission>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  const boundedContextOptions$ = queryGet(
    BOUNDED_CONTEXT_LIST_CONFIG.queryGet,
    BOUNDED_CONTEXT_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as IamBoundedContext[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    boundedContextOptions: boundedContextOptions$,
  });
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
