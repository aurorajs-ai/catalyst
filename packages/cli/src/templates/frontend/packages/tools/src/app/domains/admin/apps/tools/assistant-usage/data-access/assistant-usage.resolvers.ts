/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsAssistantUsage } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { ASSISTANT_USAGE_DETAIL_CONFIG } from './assistant-usage.detail-config';
import { ASSISTANT_USAGE_LIST_CONFIG } from './assistant-usage.list-config';
export const assistantUsageListResolver: ResolveFn<DataTableData<ToolsAssistantUsage>> = () => {
  const { queryPagination, paginationKey } = ASSISTANT_USAGE_LIST_CONFIG;
  return queryPaginate<ToolsAssistantUsage>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const assistantUsageNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const assistantUsageDetailResolver: ResolveFn<ToolsAssistantUsage | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ASSISTANT_USAGE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsAssistantUsage | null),
  );
};
