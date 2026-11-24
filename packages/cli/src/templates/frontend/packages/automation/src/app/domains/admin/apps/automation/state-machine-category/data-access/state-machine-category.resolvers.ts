/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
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
import { type AutomationStateMachineCategory } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getStateMachineCategoryStandaloneColumns } from '../state-machine-category.columns';
import { STATE_MACHINE_CATEGORY_DETAIL_CONFIG } from './state-machine-category.detail-config';
import { STATE_MACHINE_CATEGORY_LIST_CONFIG } from './state-machine-category.list-config';
export const stateMachineCategoryListResolver: ResolveFn<
  DataTableData<AutomationStateMachineCategory>
> = () => {
  const { queryPagination, paginationKey } = STATE_MACHINE_CATEGORY_LIST_CONFIG;
  const relations = getRelationsNode(getStateMachineCategoryStandaloneColumns());
  return queryPaginate<AutomationStateMachineCategory>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const stateMachineCategoryNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const stateMachineCategoryDetailResolver: ResolveFn<
  AutomationStateMachineCategory | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = STATE_MACHINE_CATEGORY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationStateMachineCategory | null),
  );
};
