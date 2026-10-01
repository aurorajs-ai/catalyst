/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type AutomationRulesEngineMailbox } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { RULES_ENGINE_MAILBOX_DETAIL_CONFIG } from './rules-engine-mailbox.detail-config';
import { RULES_ENGINE_MAILBOX_LIST_CONFIG } from './rules-engine-mailbox.list-config';
export const rulesEngineMailboxListResolver: ResolveFn<
  DataTableData<AutomationRulesEngineMailbox>
> = () => {
  const { queryPagination, paginationKey } = RULES_ENGINE_MAILBOX_LIST_CONFIG;
  return queryPaginate<AutomationRulesEngineMailbox>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const rulesEngineMailboxNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const rulesEngineMailboxDetailResolver: ResolveFn<AutomationRulesEngineMailbox | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = RULES_ENGINE_MAILBOX_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as AutomationRulesEngineMailbox | null),
  );
};
