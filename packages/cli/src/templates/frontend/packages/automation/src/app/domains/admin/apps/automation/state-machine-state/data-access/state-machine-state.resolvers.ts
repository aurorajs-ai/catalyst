/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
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
import { environment } from 'environments/environment';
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
