/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type AutomationRulesEngineOperator } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { RULES_ENGINE_OPERATOR_DETAIL_CONFIG } from './rules-engine-operator.detail-config';
import { RULES_ENGINE_OPERATOR_LIST_CONFIG } from './rules-engine-operator.list-config';
export const rulesEngineOperatorListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineOperator>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_OPERATOR_LIST_CONFIG;
  return queryPaginate<AutomationRulesEngineOperator>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const rulesEngineOperatorNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineOperatorDetailResolver: ResolveFn<AutomationRulesEngineOperator | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_OPERATOR_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineOperator | null),
  );
};
