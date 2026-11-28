/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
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
import { type SapIntegrationSapPullRecord } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getSapPullRecordStandaloneColumns } from '../sap-pull-record.columns';
import { SAP_PULL_RECORD_DETAIL_CONFIG } from './sap-pull-record.detail-config';
import { SAP_PULL_RECORD_LIST_CONFIG } from './sap-pull-record.list-config';
export const sapPullRecordListResolver: ResolveFn<{
  pagination: DataTableData<SapIntegrationSapPullRecord> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = SAP_PULL_RECORD_LIST_CONFIG;
  const columns = getSapPullRecordStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'sapIntegration.sapPullRecord.list',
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
    : queryPaginate<SapIntegrationSapPullRecord>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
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
