/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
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
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getSapSyncStateStandaloneColumns } from '../sap-sync-state.columns';
import { SAP_SYNC_STATE_DETAIL_CONFIG } from './sap-sync-state.detail-config';
import { SAP_SYNC_STATE_LIST_CONFIG } from './sap-sync-state.list-config';
export const sapSyncStateListResolver: ResolveFn<{
  pagination: DataTableData<SapIntegrationSapSyncState> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = SAP_SYNC_STATE_LIST_CONFIG;
  const columns = getSapSyncStateStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'sapIntegration.sapSyncState.list',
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
    : queryPaginate<SapIntegrationSapSyncState>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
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
