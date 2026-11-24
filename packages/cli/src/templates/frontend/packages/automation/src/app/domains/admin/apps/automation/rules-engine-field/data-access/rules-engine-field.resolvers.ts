/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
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
import { type AutomationRulesEngineField } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getRulesEngineFieldStandaloneColumns } from '../rules-engine-field.columns';
import { RULES_ENGINE_FIELD_DETAIL_CONFIG } from './rules-engine-field.detail-config';
import { RULES_ENGINE_FIELD_LIST_CONFIG } from './rules-engine-field.list-config';
export const rulesEngineFieldListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineField>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_FIELD_LIST_CONFIG;
  const relations = getRelationsNode(getRulesEngineFieldStandaloneColumns());
  return queryPaginate<AutomationRulesEngineField>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const rulesEngineFieldNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineFieldDetailResolver: ResolveFn<AutomationRulesEngineField | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_FIELD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineField | null),
  );
};
