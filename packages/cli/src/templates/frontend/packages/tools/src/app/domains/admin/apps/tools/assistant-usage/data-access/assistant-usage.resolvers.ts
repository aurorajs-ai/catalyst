/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type ToolsAssistantUsage } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getAssistantUsageStandaloneColumns } from '../assistant-usage.columns';
import { ASSISTANT_USAGE_DETAIL_CONFIG } from './assistant-usage.detail-config';
import { ASSISTANT_USAGE_LIST_CONFIG } from './assistant-usage.list-config';
export const assistantUsageListResolver: ResolveFn<{
  pagination: DataTableData<ToolsAssistantUsage> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = ASSISTANT_USAGE_LIST_CONFIG;
  const columns = getAssistantUsageStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'tools.assistantUsage.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<ToolsAssistantUsage>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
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
