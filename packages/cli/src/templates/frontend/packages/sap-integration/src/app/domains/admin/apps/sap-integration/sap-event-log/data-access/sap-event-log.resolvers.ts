/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type SapIntegrationSapEventLog } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SAP_EVENT_LOG_DETAIL_CONFIG } from './sap-event-log.detail-config';
import { SAP_EVENT_LOG_LIST_CONFIG } from './sap-event-log.list-config';
export const sapEventLogListResolver: ResolveFn<DataTableData<SapIntegrationSapEventLog>> = () => {
  const { queryPagination, paginationKey } = SAP_EVENT_LOG_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapEventLog>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sapEventLogNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapEventLogDetailResolver: ResolveFn<SapIntegrationSapEventLog | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SAP_EVENT_LOG_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as SapIntegrationSapEventLog | null),
  );
};
