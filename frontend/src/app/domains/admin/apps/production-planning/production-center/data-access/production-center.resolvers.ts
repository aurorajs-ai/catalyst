/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ProductionPlanningProductionCenter } from '@src/src/app/aurora.types';
import { PRODUCTION_CENTER_DETAIL_CONFIG } from './production-center.detail-config';
import { PRODUCTION_CENTER_LIST_CONFIG } from './production-center.list-config';
export const productionCenterListResolver: ResolveFn<
  DataTableData<ProductionPlanningProductionCenter>
> = () => {
  const { queryPagination, paginationKey, fields } = PRODUCTION_CENTER_LIST_CONFIG;
  return queryPaginate<ProductionPlanningProductionCenter>(queryPagination, paginationKey, fields, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const productionCenterNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const productionCenterDetailResolver: ResolveFn<
  ProductionPlanningProductionCenter | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PRODUCTION_CENTER_DETAIL_CONFIG;
  return queryFindById<ProductionPlanningProductionCenter>(queryObject, objectKey, id, fields);
};
