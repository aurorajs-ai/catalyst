/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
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
import { type ReportingReportCategory } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getReportCategoryStandaloneColumns } from '../report-category.columns';
import { REPORT_CATEGORY_DETAIL_CONFIG } from './report-category.detail-config';
import { REPORT_CATEGORY_LIST_CONFIG } from './report-category.list-config';
export const reportCategoryListResolver: ResolveFn<{
  pagination: DataTableData<ReportingReportCategory> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = REPORT_CATEGORY_LIST_CONFIG;
  const columns = getReportCategoryStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'reporting.reportCategory.list',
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
    : queryPaginate<ReportingReportCategory>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const reportCategoryNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const reportCategoryDetailResolver: ResolveFn<ReportingReportCategory | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = REPORT_CATEGORY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ReportingReportCategory | null),
  );
};
