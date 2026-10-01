/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type AutomationRulesEngineDestinationCode } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { RULES_ENGINE_DESTINATION_CODE_DETAIL_CONFIG } from './rules-engine-destination-code.detail-config';
import { RULES_ENGINE_DESTINATION_CODE_LIST_CONFIG } from './rules-engine-destination-code.list-config';
export const rulesEngineDestinationCodeListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineDestinationCode>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_DESTINATION_CODE_LIST_CONFIG;
  return queryPaginate<AutomationRulesEngineDestinationCode>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const rulesEngineDestinationCodeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineDestinationCodeDetailResolver: ResolveFn<
  AutomationRulesEngineDestinationCode | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_DESTINATION_CODE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineDestinationCode | null),
  );
};
