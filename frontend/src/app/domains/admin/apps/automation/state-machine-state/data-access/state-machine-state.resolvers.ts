/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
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
import { type AutomationStateMachineState } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { forkJoin, map, of } from 'rxjs';
import { getStateMachineStateStandaloneColumns } from '../state-machine-state.columns';
import { STATE_MACHINE_STATE_DETAIL_CONFIG } from './state-machine-state.detail-config';
import { STATE_MACHINE_STATE_LIST_CONFIG } from './state-machine-state.list-config';
export const stateMachineStateListResolver: ResolveFn<{
  pagination: DataTableData<AutomationStateMachineState> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = STATE_MACHINE_STATE_LIST_CONFIG;
  const columns = getStateMachineStateStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.stateMachineState.list',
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
    : queryPaginate<AutomationStateMachineState>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const stateMachineStateNewResolver: ResolveFn<
  AutomationStateMachineState | null | boolean
> = (route) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey } = STATE_MACHINE_STATE_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
    }).pipe(map((item) => (item ?? null) as AutomationStateMachineState | null));
  }
  return true;
};

export const stateMachineStateDetailResolver: ResolveFn<AutomationStateMachineState | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = STATE_MACHINE_STATE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
  }).pipe(map((item) => (item ?? null) as AutomationStateMachineState | null));
};
