/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type SapIntegrationSapPullSource } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SAP_PULL_SOURCE_DETAIL_CONFIG } from './sap-pull-source.detail-config';
import { SAP_PULL_SOURCE_LIST_CONFIG } from './sap-pull-source.list-config';
export const sapPullSourceListResolver: ResolveFn<
  DataTableData<SapIntegrationSapPullSource>
> = () => {
  const { queryPagination, paginationKey } = SAP_PULL_SOURCE_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapPullSource>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sapPullSourceNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapPullSourceDetailResolver: ResolveFn<SapIntegrationSapPullSource | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SAP_PULL_SOURCE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as SapIntegrationSapPullSource | null),
  );
};
