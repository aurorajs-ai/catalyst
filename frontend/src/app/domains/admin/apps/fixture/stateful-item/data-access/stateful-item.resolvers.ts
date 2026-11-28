/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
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
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type FixtureStatefulItem } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getStatefulItemStandaloneColumns } from '../stateful-item.columns';
import { STATEFUL_ITEM_DETAIL_CONFIG } from './stateful-item.detail-config';
import { STATEFUL_ITEM_LIST_CONFIG } from './stateful-item.list-config';
export const statefulItemListResolver: ResolveFn<{
  pagination: DataTableData<FixtureStatefulItem> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = STATEFUL_ITEM_LIST_CONFIG;
  const columns = getStatefulItemStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'fixture.statefulItem.list',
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
    : queryPaginate<FixtureStatefulItem>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const statefulItemNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const statefulItemDetailResolver: ResolveFn<FixtureStatefulItem | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATEFUL_ITEM_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as FixtureStatefulItem | null),
  );
};
