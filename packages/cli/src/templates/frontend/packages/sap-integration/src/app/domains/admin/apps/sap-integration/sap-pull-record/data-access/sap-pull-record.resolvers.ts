/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type SapIntegrationSapPullRecord } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { SAP_PULL_RECORD_DETAIL_CONFIG } from './sap-pull-record.detail-config';
import { SAP_PULL_RECORD_LIST_CONFIG } from './sap-pull-record.list-config';
export const sapPullRecordListResolver: ResolveFn<
  DataTableData<SapIntegrationSapPullRecord>
> = () => {
  const { queryPagination, paginationKey } = SAP_PULL_RECORD_LIST_CONFIG;
  return queryPaginate<SapIntegrationSapPullRecord>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const sapPullRecordNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapPullRecordDetailResolver: ResolveFn<SapIntegrationSapPullRecord | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SAP_PULL_RECORD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as SapIntegrationSapPullRecord | null),
  );
};
