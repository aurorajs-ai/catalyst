/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type IamRole, type ToolsAssistantUsagePolicy } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { ROLE_LIST_CONFIG } from '../../../iam/role/data-access';
import { getAssistantUsagePolicyStandaloneColumns } from '../assistant-usage-policy.columns';
import { ASSISTANT_USAGE_POLICY_DETAIL_CONFIG } from './assistant-usage-policy.detail-config';
import { ASSISTANT_USAGE_POLICY_LIST_CONFIG } from './assistant-usage-policy.list-config';
export const assistantUsagePolicyListResolver: ResolveFn<{
  pagination: DataTableData<ToolsAssistantUsagePolicy> | undefined;
  workingState: ResolvedWorkingState;
  roleOptions: IamRole[];
}> = (route) => {
  const { queryPagination, paginationKey } = ASSISTANT_USAGE_POLICY_LIST_CONFIG;
  const columns = getAssistantUsagePolicyStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'tools.assistantUsagePolicy.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<ToolsAssistantUsagePolicy>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  const roleOptions$ = queryPaginate<IamRole>(
    ROLE_LIST_CONFIG.queryPagination,
    ROLE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    roleOptions: roleOptions$,
  });
};

export const assistantUsagePolicyNewResolver: ResolveFn<{
  roleOptions: IamRole[];
}> = () => {
  const roleOptions$ = queryPaginate<IamRole>(
    ROLE_LIST_CONFIG.queryPagination,
    ROLE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ roleOptions: roleOptions$ });
};

export const assistantUsagePolicyDetailResolver: ResolveFn<
  {
    item: ToolsAssistantUsagePolicy | null;
    roleOptions: IamRole[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ASSISTANT_USAGE_POLICY_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { role: true } },
  }).pipe(map((item) => (item ?? null) as ToolsAssistantUsagePolicy | null));
  const roleOptions$ = queryPaginate<IamRole>(
    ROLE_LIST_CONFIG.queryPagination,
    ROLE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ item: item$, roleOptions: roleOptions$ });
};
