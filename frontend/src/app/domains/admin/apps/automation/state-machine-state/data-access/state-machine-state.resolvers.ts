/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-state.aurora.yaml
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
import { type AutomationStateMachineState } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getStateMachineStateStandaloneColumns } from '../state-machine-state.columns';
import { STATE_MACHINE_STATE_DETAIL_CONFIG } from './state-machine-state.detail-config';
import { STATE_MACHINE_STATE_LIST_CONFIG } from './state-machine-state.list-config';
export const stateMachineStateListResolver: ResolveFn<
  DataTableData<AutomationStateMachineState>
> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_STATE_LIST_CONFIG;
  const relations = getRelationsNode(getStateMachineStateStandaloneColumns());
  return queryPaginate<AutomationStateMachineState>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const stateMachineStateNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const stateMachineStateDetailResolver: ResolveFn<AutomationStateMachineState | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_STATE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationStateMachineState | null),
  );
};
