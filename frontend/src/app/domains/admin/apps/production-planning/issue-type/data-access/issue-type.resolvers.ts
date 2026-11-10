/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ProductionPlanningIssueType } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { ISSUE_TYPE_DETAIL_CONFIG } from './issue-type.detail-config';
import { ISSUE_TYPE_LIST_CONFIG } from './issue-type.list-config';
export const issueTypeListResolver: ResolveFn<DataTableData<ProductionPlanningIssueType>> = () => {
  const { queryPagination, paginationKey } = ISSUE_TYPE_LIST_CONFIG;
  return queryPaginate<ProductionPlanningIssueType>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const issueTypeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const issueTypeDetailResolver: ResolveFn<ProductionPlanningIssueType | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ISSUE_TYPE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningIssueType | null),
  );
};
