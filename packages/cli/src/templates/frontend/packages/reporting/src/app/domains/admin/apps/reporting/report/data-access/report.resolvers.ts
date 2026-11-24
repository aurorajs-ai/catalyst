/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ReportingReport } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getReportStandaloneColumns } from '../report.columns';
import { REPORT_DETAIL_CONFIG } from './report.detail-config';
import { REPORT_LIST_CONFIG } from './report.list-config';
export const reportListResolver: ResolveFn<DataTableData<ReportingReport>> = () => {
  const { queryPagination, paginationKey } = REPORT_LIST_CONFIG;
  const relations = getRelationsNode(getReportStandaloneColumns());
  return queryPaginate<ReportingReport>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const reportNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const reportDetailResolver: ResolveFn<ReportingReport | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = REPORT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ReportingReport | null),
  );
};
