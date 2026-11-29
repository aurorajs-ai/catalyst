/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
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
import { type SapIntegrationSapPullSource } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getSapPullSourceStandaloneColumns } from '../sap-pull-source.columns';
import { SAP_PULL_SOURCE_DETAIL_CONFIG } from './sap-pull-source.detail-config';
import { SAP_PULL_SOURCE_LIST_CONFIG } from './sap-pull-source.list-config';
export const sapPullSourceListResolver: ResolveFn<{
  pagination: DataTableData<SapIntegrationSapPullSource> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = SAP_PULL_SOURCE_LIST_CONFIG;
  const columns = getSapPullSourceStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'sapIntegration.sapPullSource.list',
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
    : queryPaginate<SapIntegrationSapPullSource>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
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
