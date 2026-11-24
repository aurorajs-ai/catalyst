/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SAP_SYNC_STATE_DETAIL_CONFIG } from './sap-sync-state.detail-config';
import { SAP_SYNC_STATE_LIST_CONFIG } from './sap-sync-state.list-config';
export const sapSyncStateListResolver: ResolveFn<
  DataTableData<SapIntegrationSapSyncState>
> = () => {
  const { queryPagination, paginationKey } = SAP_SYNC_STATE_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapSyncState>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sapSyncStateNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapSyncStateDetailResolver: ResolveFn<SapIntegrationSapSyncState | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SAP_SYNC_STATE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as SapIntegrationSapSyncState | null),
  );
};
