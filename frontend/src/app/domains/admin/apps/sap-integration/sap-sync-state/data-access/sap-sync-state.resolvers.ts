/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import { buildSortOrder, DEFAULT_PAGE_SIZE, queryPaginate, type DataTableData } from '@aurora';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { SAP_SYNC_STATE_LIST_CONFIG } from './sap-sync-state.list-config';

export const sapSyncStateListResolver: ResolveFn<
  DataTableData<SapIntegrationSapSyncState>
> = () => {
  const { queryPagination, paginationKey, fields } = SAP_SYNC_STATE_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapSyncState>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};
