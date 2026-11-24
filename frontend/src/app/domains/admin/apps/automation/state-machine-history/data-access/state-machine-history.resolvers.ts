/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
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
import { type AutomationStateMachineHistory } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getStateMachineHistoryStandaloneColumns } from '../state-machine-history.columns';
import { STATE_MACHINE_HISTORY_DETAIL_CONFIG } from './state-machine-history.detail-config';
import { STATE_MACHINE_HISTORY_LIST_CONFIG } from './state-machine-history.list-config';
export const stateMachineHistoryListResolver: ResolveFn<
  DataTableData<AutomationStateMachineHistory>
> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_HISTORY_LIST_CONFIG;
  const relations = getRelationsNode(getStateMachineHistoryStandaloneColumns());
  return queryPaginate<AutomationStateMachineHistory>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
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
