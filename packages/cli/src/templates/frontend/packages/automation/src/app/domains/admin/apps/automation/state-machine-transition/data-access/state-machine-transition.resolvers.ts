/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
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
import {
  type AutomationStateMachineMachine,
  type AutomationStateMachineState,
  type AutomationStateMachineTransition,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { STATE_MACHINE_MACHINE_LIST_CONFIG } from '../../state-machine-machine';
import { STATE_MACHINE_STATE_LIST_CONFIG } from '../../state-machine-state';
import { getStateMachineTransitionStandaloneColumns } from '../state-machine-transition.columns';
import { STATE_MACHINE_TRANSITION_DETAIL_CONFIG } from './state-machine-transition.detail-config';
import { STATE_MACHINE_TRANSITION_LIST_CONFIG } from './state-machine-transition.list-config';
export const stateMachineTransitionListResolver: ResolveFn<{
  pagination: DataTableData<AutomationStateMachineTransition>;
}> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_TRANSITION_LIST_CONFIG;
  const relations = getRelationsNode(getStateMachineTransitionStandaloneColumns());
  const pagination$ = queryPaginate<AutomationStateMachineTransition>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  return forkJoin({ pagination: pagination$ });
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
