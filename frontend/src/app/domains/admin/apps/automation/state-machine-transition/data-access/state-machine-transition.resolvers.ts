/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type AutomationStateMachineTransition } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getStateMachineTransitionStandaloneColumns } from '../state-machine-transition.columns';
import { STATE_MACHINE_TRANSITION_DETAIL_CONFIG } from './state-machine-transition.detail-config';
import { STATE_MACHINE_TRANSITION_LIST_CONFIG } from './state-machine-transition.list-config';
export const stateMachineTransitionListResolver: ResolveFn<
  DataTableData<AutomationStateMachineTransition>
> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_TRANSITION_LIST_CONFIG;
  const relations = getRelationsNode(getStateMachineTransitionStandaloneColumns());
  return queryPaginate<AutomationStateMachineTransition>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const stateMachineTransitionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const stateMachineTransitionDetailResolver: ResolveFn<
  AutomationStateMachineTransition | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_TRANSITION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationStateMachineTransition | null),
  );
};
