/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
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
  type AutomationRulesEngineEntity,
  type AutomationRulesEngineRule,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { RULES_ENGINE_ENTITY_LIST_CONFIG } from '../../rules-engine-entity';
import { getRulesEngineRuleStandaloneColumns } from '../rules-engine-rule.columns';
import { RULES_ENGINE_RULE_DETAIL_CONFIG } from './rules-engine-rule.detail-config';
import { RULES_ENGINE_RULE_LIST_CONFIG } from './rules-engine-rule.list-config';
export const rulesEngineRuleListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineRule>;
}> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_RULE_LIST_CONFIG;
  const relations = getRelationsNode(getRulesEngineRuleStandaloneColumns());
  const pagination$ = queryPaginate<AutomationRulesEngineRule>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  return forkJoin({ pagination: pagination$ });
};

export const rulesEngineRuleNewResolver: ResolveFn<{
  entityOptions: AutomationRulesEngineEntity[];
}> = () => {
  const entityOptions$ = queryGet(
    RULES_ENGINE_ENTITY_LIST_CONFIG.queryGet,
    RULES_ENGINE_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineEntity[]));
  return forkJoin({ entityOptions: entityOptions$ });
};

export const rulesEngineRuleDetailResolver: ResolveFn<
  {
    item: AutomationRulesEngineRule | null;
    entityOptions: AutomationRulesEngineEntity[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_RULE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineRule | null),
  );
  const entityOptions$ = queryGet(
    RULES_ENGINE_ENTITY_LIST_CONFIG.queryGet,
    RULES_ENGINE_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineEntity[]));
  return forkJoin({ item: item$, entityOptions: entityOptions$ });
};
