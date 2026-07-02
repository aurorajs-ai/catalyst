/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationIncludes,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ReportingReport } from '@src/src/app/aurora.types';
import { getReportStandaloneColumns } from '../report.columns';
import { REPORT_DETAIL_CONFIG } from './report.detail-config';
import { REPORT_LIST_CONFIG } from './report.list-config';
export const reportListResolver: ResolveFn<DataTableData<ReportingReport>> = () => {
  const { queryPagination, paginationKey, fields } = REPORT_LIST_CONFIG;
  const include = getRelationIncludes(getReportStandaloneColumns());
  return queryPaginate<ReportingReport>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      include: include.length > 0 ? include : undefined,
    },
  });
};

export const reportNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const reportDetailResolver: ResolveFn<ReportingReport | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = REPORT_DETAIL_CONFIG;
  return queryFindById<ReportingReport>(queryObject, objectKey, id, fields);
};
