/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ProductionPlanningProcess } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { PROCESS_DETAIL_CONFIG } from './process.detail-config';
import { PROCESS_LIST_CONFIG } from './process.list-config';
export const processListResolver: ResolveFn<DataTableData<ProductionPlanningProcess>> = () => {
  const { queryPagination, paginationKey } = PROCESS_LIST_CONFIG;
  return queryPaginate<ProductionPlanningProcess>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const processNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const processDetailResolver: ResolveFn<ProductionPlanningProcess | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PROCESS_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningProcess | null),
  );
};
