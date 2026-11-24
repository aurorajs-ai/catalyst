/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type AutomationRulesEngineEntity } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { RULES_ENGINE_ENTITY_DETAIL_CONFIG } from './rules-engine-entity.detail-config';
import { RULES_ENGINE_ENTITY_LIST_CONFIG } from './rules-engine-entity.list-config';
export const rulesEngineEntityListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineEntity>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_ENTITY_LIST_CONFIG;
  return queryPaginate<AutomationRulesEngineEntity>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const rulesEngineEntityNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineEntityDetailResolver: ResolveFn<AutomationRulesEngineEntity | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_ENTITY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineEntity | null),
  );
};
