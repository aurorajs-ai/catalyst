/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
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
import { type IamTenant } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { TENANT_LIST_CONFIG } from '../../tenant';
import { getTenantStandaloneColumns } from '../tenant.columns';
import { TENANT_DETAIL_CONFIG } from './tenant.detail-config';
export const tenantListResolver: ResolveFn<{
  pagination: DataTableData<IamTenant> | undefined;
  workingState: ResolvedWorkingState;
  parentOptions: IamTenant[];
}> = (route) => {
  const { queryPagination, paginationKey } = TENANT_LIST_CONFIG;
  const columns = getTenantStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'iam.tenant.list',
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
    : queryPaginate<IamTenant>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    parentOptions: parentOptions$,
  });
};

export const tenantNewResolver: ResolveFn<{
  parentOptions: IamTenant[];
}> = () => {
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({ parentOptions: parentOptions$ });
};

export const tenantDetailResolver: ResolveFn<
  {
    item: IamTenant | null;
    parentOptions: IamTenant[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TENANT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamTenant | null),
  );
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({ item: item$, parentOptions: parentOptions$ });
};
