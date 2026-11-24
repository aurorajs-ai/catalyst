/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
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
import { type AutomationRulesEngineActionType } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getRulesEngineActionTypeStandaloneColumns } from '../rules-engine-action-type.columns';
import { RULES_ENGINE_ACTION_TYPE_DETAIL_CONFIG } from './rules-engine-action-type.detail-config';
import { RULES_ENGINE_ACTION_TYPE_LIST_CONFIG } from './rules-engine-action-type.list-config';
export const rulesEngineActionTypeListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineActionType>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_ACTION_TYPE_LIST_CONFIG;
  const relations = getRelationsNode(getRulesEngineActionTypeStandaloneColumns());
  return queryPaginate<AutomationRulesEngineActionType>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const rulesEngineActionTypeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineActionTypeDetailResolver: ResolveFn<
  AutomationRulesEngineActionType | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_ACTION_TYPE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineActionType | null),
  );
};
