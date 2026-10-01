/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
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
  type AutomationRulesEngineCondition,
  type AutomationRulesEngineField,
  type AutomationRulesEngineOperator,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { RULES_ENGINE_FIELD_LIST_CONFIG } from '../../rules-engine-field';
import { RULES_ENGINE_OPERATOR_LIST_CONFIG } from '../../rules-engine-operator';
import { getRulesEngineConditionStandaloneColumns } from '../rules-engine-condition.columns';
import { RULES_ENGINE_CONDITION_DETAIL_CONFIG } from './rules-engine-condition.detail-config';
import { RULES_ENGINE_CONDITION_LIST_CONFIG } from './rules-engine-condition.list-config';
export const rulesEngineConditionListResolver: ResolveFn<{
  pagination: DataTableData<AutomationRulesEngineCondition>;
  fieldOptions: AutomationRulesEngineField[];
  operatorOptions: AutomationRulesEngineOperator[];
}> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_CONDITION_LIST_CONFIG;
  const relations = getRelationsNode(getRulesEngineConditionStandaloneColumns());
  const pagination$ = queryPaginate<AutomationRulesEngineCondition>(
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
  const fieldOptions$ = queryGet(
    RULES_ENGINE_FIELD_LIST_CONFIG.queryGet,
    RULES_ENGINE_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineField[]));
  const operatorOptions$ = queryGet(
    RULES_ENGINE_OPERATOR_LIST_CONFIG.queryGet,
    RULES_ENGINE_OPERATOR_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineOperator[]));
  return forkJoin({
    pagination: pagination$,
    fieldOptions: fieldOptions$,
    operatorOptions: operatorOptions$,
  });
};

export const rulesEngineConditionNewResolver: ResolveFn<{
  fieldOptions: AutomationRulesEngineField[];
  operatorOptions: AutomationRulesEngineOperator[];
}> = () => {
  const fieldOptions$ = queryGet(
    RULES_ENGINE_FIELD_LIST_CONFIG.queryGet,
    RULES_ENGINE_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineField[]));
  const operatorOptions$ = queryGet(
    RULES_ENGINE_OPERATOR_LIST_CONFIG.queryGet,
    RULES_ENGINE_OPERATOR_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineOperator[]));
  return forkJoin({ fieldOptions: fieldOptions$, operatorOptions: operatorOptions$ });
};

export const rulesEngineConditionDetailResolver: ResolveFn<
  {
    item: AutomationRulesEngineCondition | null;
    fieldOptions: AutomationRulesEngineField[];
    operatorOptions: AutomationRulesEngineOperator[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_CONDITION_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineCondition | null),
  );
  const fieldOptions$ = queryGet(
    RULES_ENGINE_FIELD_LIST_CONFIG.queryGet,
    RULES_ENGINE_FIELD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineField[]));
  const operatorOptions$ = queryGet(
    RULES_ENGINE_OPERATOR_LIST_CONFIG.queryGet,
    RULES_ENGINE_OPERATOR_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as AutomationRulesEngineOperator[]));
  return forkJoin({ item: item$, fieldOptions: fieldOptions$, operatorOptions: operatorOptions$ });
};
