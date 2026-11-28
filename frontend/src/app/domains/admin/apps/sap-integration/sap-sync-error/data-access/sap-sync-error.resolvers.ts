/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getSapSyncErrorStandaloneColumns } from '../sap-sync-error.columns';
import { SAP_SYNC_ERROR_DETAIL_CONFIG } from './sap-sync-error.detail-config';
import { SAP_SYNC_ERROR_LIST_CONFIG } from './sap-sync-error.list-config';
export const sapSyncErrorListResolver: ResolveFn<{
  pagination: DataTableData<SapIntegrationSapSyncError> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = SAP_SYNC_ERROR_LIST_CONFIG;
  const columns = getSapSyncErrorStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'sapIntegration.sapSyncError.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<SapIntegrationSapSyncError>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const sapSyncErrorNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const sapSyncErrorDetailResolver: ResolveFn<SapIntegrationSapSyncError | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SAP_SYNC_ERROR_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as SapIntegrationSapSyncError | null),
  );
};
