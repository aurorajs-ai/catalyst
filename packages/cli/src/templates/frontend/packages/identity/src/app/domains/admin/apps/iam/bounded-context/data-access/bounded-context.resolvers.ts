/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type IamBoundedContext } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getBoundedContextStandaloneColumns } from '../bounded-context.columns';
import { BOUNDED_CONTEXT_DETAIL_CONFIG } from './bounded-context.detail-config';
import { BOUNDED_CONTEXT_LIST_CONFIG } from './bounded-context.list-config';
export const boundedContextListResolver: ResolveFn<{
  pagination: DataTableData<IamBoundedContext> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = BOUNDED_CONTEXT_LIST_CONFIG;
  const columns = getBoundedContextStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'iam.boundedContext.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<IamBoundedContext>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const boundedContextNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const boundedContextDetailResolver: ResolveFn<IamBoundedContext | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BOUNDED_CONTEXT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamBoundedContext | null),
  );
};
