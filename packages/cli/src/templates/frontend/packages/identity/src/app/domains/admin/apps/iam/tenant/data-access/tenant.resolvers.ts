/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type IamTenant } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { TENANT_LIST_CONFIG } from '../../tenant';
import { getTenantStandaloneColumns } from '../tenant.columns';
import { TENANT_DETAIL_CONFIG } from './tenant.detail-config';
export const tenantListResolver: ResolveFn<{
  pagination: DataTableData<IamTenant>;
  parentOptions: IamTenant[];
}> = () => {
  const { queryPagination, paginationKey } = TENANT_LIST_CONFIG;
  const relations = getRelationsNode(getTenantStandaloneColumns());
  const pagination$ = queryPaginate<IamTenant>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({ pagination: pagination$, parentOptions: parentOptions$ });
};

export const tenantNewResolver: ResolveFn<{
  parentOptions: IamTenant[];
}> = () => {
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({ parentOptions: parentOptions$ });
};

export const tenantDetailResolver: ResolveFn<
  {
    item: IamTenant | null;
    parentOptions: IamTenant[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TENANT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as IamTenant | null),
  );
  const parentOptions$ = queryGet(TENANT_LIST_CONFIG.queryGet, TENANT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as IamTenant[]));
  return forkJoin({ item: item$, parentOptions: parentOptions$ });
};
