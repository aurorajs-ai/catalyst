/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationIncludes,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamAccount, type IamTenant } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { TENANT_LIST_CONFIG } from '../../tenant/data-access/tenant.list-config';
import { getAccountStandaloneColumns } from '../account.columns';
import { ACCOUNT_DETAIL_CONFIG } from './account.detail-config';
import { ACCOUNT_LIST_CONFIG } from './account.list-config';
export const accountListResolver: ResolveFn<{
  pagination: DataTableData<IamAccount>;
  tenantOptions: IamTenant[];
}> = () => {
  const { queryPagination, paginationKey, fields } = ACCOUNT_LIST_CONFIG;
  const include = getRelationIncludes(getAccountStandaloneColumns());
  const pagination$ = queryPaginate<IamAccount>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      include: include.length > 0 ? include : undefined,
    },
  });
  const tenantOptions$ = queryPaginate<IamTenant>(
    TENANT_LIST_CONFIG.queryPagination,
    TENANT_LIST_CONFIG.paginationKey,
    TENANT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ pagination: pagination$, tenantOptions: tenantOptions$ });
};

export const accountNewResolver: ResolveFn<{
  tenantOptions: IamTenant[];
}> = () => {
  const tenantOptions$ = queryPaginate<IamTenant>(
    TENANT_LIST_CONFIG.queryPagination,
    TENANT_LIST_CONFIG.paginationKey,
    TENANT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ tenantOptions: tenantOptions$ });
};

export const accountDetailResolver: ResolveFn<
  {
    item: IamAccount | null;
    tenantOptions: IamTenant[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = ACCOUNT_DETAIL_CONFIG;
  const item$ = queryFindById<IamAccount>(queryObject, objectKey, id, fields);
  const tenantOptions$ = queryPaginate<IamTenant>(
    TENANT_LIST_CONFIG.queryPagination,
    TENANT_LIST_CONFIG.paginationKey,
    TENANT_LIST_CONFIG.fields,
    { query: { offset: 0, limit: 1000, order: buildSortOrder([]) } },
  ).pipe(map((d) => d.rows));
  return forkJoin({ item: item$, tenantOptions: tenantOptions$ });
};
