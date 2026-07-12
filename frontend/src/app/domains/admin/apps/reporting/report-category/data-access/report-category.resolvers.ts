/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ReportingReportCategory } from '@src/src/app/aurora.types';
import { REPORT_CATEGORY_DETAIL_CONFIG } from './report-category.detail-config';
import { REPORT_CATEGORY_LIST_CONFIG } from './report-category.list-config';
export const reportCategoryListResolver: ResolveFn<DataTableData<ReportingReportCategory>> = () => {
  const { queryPagination, paginationKey, fields } = REPORT_CATEGORY_LIST_CONFIG;
  return queryPaginate<ReportingReportCategory>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const reportCategoryNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const reportCategoryDetailResolver: ResolveFn<ReportingReportCategory | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = REPORT_CATEGORY_DETAIL_CONFIG;
  return queryFindById<ReportingReportCategory>(queryObject, objectKey, id, fields);
};
