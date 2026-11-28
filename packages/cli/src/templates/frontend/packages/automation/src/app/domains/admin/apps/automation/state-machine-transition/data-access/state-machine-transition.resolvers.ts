/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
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
import {
  type AutomationStateMachineMachine,
  type AutomationStateMachineState,
  type AutomationStateMachineTransition,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { STATE_MACHINE_MACHINE_LIST_CONFIG } from '../../state-machine-machine';
import { STATE_MACHINE_STATE_LIST_CONFIG } from '../../state-machine-state';
import { getStateMachineTransitionStandaloneColumns } from '../state-machine-transition.columns';
import { STATE_MACHINE_TRANSITION_DETAIL_CONFIG } from './state-machine-transition.detail-config';
import { STATE_MACHINE_TRANSITION_LIST_CONFIG } from './state-machine-transition.list-config';
export const stateMachineTransitionListResolver: ResolveFn<{
  pagination: DataTableData<AutomationStateMachineTransition> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = STATE_MACHINE_TRANSITION_LIST_CONFIG;
  const columns = getStateMachineTransitionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'automation.stateMachineTransition.list',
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
    : queryPaginate<AutomationStateMachineTransition>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const stateMachineTransitionNewResolver: ResolveFn<{
  machineOptions: AutomationStateMachineMachine[];
  fromStateOptions: AutomationStateMachineState[];
  toStateOptions: AutomationStateMachineState[];
}> = () => {
  const machineOptions$ = queryGet(
    STATE_MACHINE_MACHINE_LIST_CONFIG.queryGet,
    STATE_MACHINE_MACHINE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineMachine[]));
  const fromStateOptions$ = queryGet(
    STATE_MACHINE_STATE_LIST_CONFIG.queryGet,
    STATE_MACHINE_STATE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineState[]));
  const toStateOptions$ = queryGet(
    STATE_MACHINE_STATE_LIST_CONFIG.queryGet,
    STATE_MACHINE_STATE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineState[]));
  return forkJoin({
    machineOptions: machineOptions$,
    fromStateOptions: fromStateOptions$,
    toStateOptions: toStateOptions$,
  });
};

export const stateMachineTransitionDetailResolver: ResolveFn<
  {
    item: AutomationStateMachineTransition | null;
    machineOptions: AutomationStateMachineMachine[];
    fromStateOptions: AutomationStateMachineState[];
    toStateOptions: AutomationStateMachineState[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_TRANSITION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationStateMachineTransition | null),
  );
  const machineOptions$ = queryGet(
    STATE_MACHINE_MACHINE_LIST_CONFIG.queryGet,
    STATE_MACHINE_MACHINE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineMachine[]));
  const fromStateOptions$ = queryGet(
    STATE_MACHINE_STATE_LIST_CONFIG.queryGet,
    STATE_MACHINE_STATE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineState[]));
  const toStateOptions$ = queryGet(
    STATE_MACHINE_STATE_LIST_CONFIG.queryGet,
    STATE_MACHINE_STATE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationStateMachineState[]));
  return forkJoin({
    item: item$,
    machineOptions: machineOptions$,
    fromStateOptions: fromStateOptions$,
    toStateOptions: toStateOptions$,
  });
};
