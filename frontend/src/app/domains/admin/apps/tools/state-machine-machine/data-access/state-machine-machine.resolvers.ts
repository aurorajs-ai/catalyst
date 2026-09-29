/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsStateMachineMachine } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { STATE_MACHINE_MACHINE_DETAIL_CONFIG } from './state-machine-machine.detail-config';
import { STATE_MACHINE_MACHINE_LIST_CONFIG } from './state-machine-machine.list-config';
export const stateMachineMachineListResolver: ResolveFn<
  DataTableData<ToolsStateMachineMachine>
> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_MACHINE_LIST_CONFIG;
  return queryPaginate<ToolsStateMachineMachine>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const stateMachineMachineNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const stateMachineMachineDetailResolver: ResolveFn<ToolsStateMachineMachine | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_MACHINE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsStateMachineMachine | null),
  );
};
