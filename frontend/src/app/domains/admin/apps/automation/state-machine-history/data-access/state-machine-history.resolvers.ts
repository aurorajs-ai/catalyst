/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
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
import { type AutomationStateMachineHistory } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getStateMachineHistoryStandaloneColumns } from '../state-machine-history.columns';
import { STATE_MACHINE_HISTORY_DETAIL_CONFIG } from './state-machine-history.detail-config';
import { STATE_MACHINE_HISTORY_LIST_CONFIG } from './state-machine-history.list-config';
export const stateMachineHistoryListResolver: ResolveFn<{
  pagination: DataTableData<AutomationStateMachineHistory> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = STATE_MACHINE_HISTORY_LIST_CONFIG;
  const columns = getStateMachineHistoryStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.stateMachineHistory.list',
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
    : queryPaginate<AutomationStateMachineHistory>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const stateMachineHistoryNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const stateMachineHistoryDetailResolver: ResolveFn<AutomationStateMachineHistory | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_HISTORY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationStateMachineHistory | null),
  );
};
