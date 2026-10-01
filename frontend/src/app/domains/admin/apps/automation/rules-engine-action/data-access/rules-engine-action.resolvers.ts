/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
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
  type AutomationRulesEngineAction,
  type AutomationRulesEngineActionType,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { RULES_ENGINE_ACTION_TYPE_LIST_CONFIG } from '../../rules-engine-action-type';
import { getRulesEngineActionStandaloneColumns } from '../rules-engine-action.columns';
import { RULES_ENGINE_ACTION_DETAIL_CONFIG } from './rules-engine-action.detail-config';
import { RULES_ENGINE_ACTION_LIST_CONFIG } from './rules-engine-action.list-config';
export const rulesEngineActionListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineAction>;
  actionTypeOptions: AutomationRulesEngineActionType[];
}> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_ACTION_LIST_CONFIG;
  const relations = getRelationsNode(getRulesEngineActionStandaloneColumns());
  const pagination$ = queryPaginate<AutomationRulesEngineAction>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const actionTypeOptions$ = queryGet(
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.queryGet,
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineActionType[]));
  return forkJoin({ pagination: pagination$, actionTypeOptions: actionTypeOptions$ });
};

export const rulesEngineActionNewResolver: ResolveFn<{
  actionTypeOptions: AutomationRulesEngineActionType[];
}> = () => {
  const actionTypeOptions$ = queryGet(
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.queryGet,
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineActionType[]));
  return forkJoin({ actionTypeOptions: actionTypeOptions$ });
};

export const rulesEngineActionDetailResolver: ResolveFn<
  {
    item: AutomationRulesEngineAction | null;
    actionTypeOptions: AutomationRulesEngineActionType[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_ACTION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineAction | null),
  );
  const actionTypeOptions$ = queryGet(
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.queryGet,
    RULES_ENGINE_ACTION_TYPE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineActionType[]));
  return forkJoin({ item: item$, actionTypeOptions: actionTypeOptions$ });
};
