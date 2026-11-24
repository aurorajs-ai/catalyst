/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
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
import { type IamRole, type ToolsAssistantUsagePolicy } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { ROLE_LIST_CONFIG } from '../../../iam/role';
import { getAssistantUsagePolicyStandaloneColumns } from '../assistant-usage-policy.columns';
import { ASSISTANT_USAGE_POLICY_DETAIL_CONFIG } from './assistant-usage-policy.detail-config';
import { ASSISTANT_USAGE_POLICY_LIST_CONFIG } from './assistant-usage-policy.list-config';
export const assistantUsagePolicyListResolver: ResolveFn<{
  pagination: DataTableData<ToolsAssistantUsagePolicy>;
  roleOptions: IamRole[];
}> = () => {
  const { queryPagination, paginationKey } = ASSISTANT_USAGE_POLICY_LIST_CONFIG;
  const relations = getRelationsNode(getAssistantUsagePolicyStandaloneColumns());
  const pagination$ = queryPaginate<ToolsAssistantUsagePolicy>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const roleOptions$ = queryPaginate<IamRole>(
    ROLE_LIST_CONFIG.queryPagination,
    ROLE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ pagination: pagination$, roleOptions: roleOptions$ });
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
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsAssistantUsagePolicy | null),
  );
  const roleOptions$ = queryPaginate<IamRole>(
    ROLE_LIST_CONFIG.queryPagination,
    ROLE_LIST_CONFIG.paginationKey,
    { query: { offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ item: item$, roleOptions: roleOptions$ });
};
