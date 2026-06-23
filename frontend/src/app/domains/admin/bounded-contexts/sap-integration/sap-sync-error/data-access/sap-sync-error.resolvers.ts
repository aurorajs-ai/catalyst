/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';
import { SAP_SYNC_ERROR_DETAIL_CONFIG } from './sap-sync-error.detail-config';
import { SAP_SYNC_ERROR_LIST_CONFIG } from './sap-sync-error.list-config';
export const sapSyncErrorListResolver: ResolveFn<
  DataTableData<SapIntegrationSapSyncError>
> = () => {
  const { queryPagination, paginationKey, fields } = SAP_SYNC_ERROR_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapSyncError>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sapSyncErrorNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapSyncErrorDetailResolver: ResolveFn<SapIntegrationSapSyncError | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = SAP_SYNC_ERROR_DETAIL_CONFIG;
  return queryFindById<SapIntegrationSapSyncError>(queryObject, objectKey, id, fields);
};
