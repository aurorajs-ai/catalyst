/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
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
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { getProductionOrderPositionStandaloneColumns } from '../production-order-position.columns';
import { PRODUCTION_ORDER_POSITION_DETAIL_CONFIG } from './production-order-position.detail-config';
import { PRODUCTION_ORDER_POSITION_LIST_CONFIG } from './production-order-position.list-config';
export const productionOrderPositionListResolver: ResolveFn<
  DataTableData<ProductionPlanningProductionOrderPosition>
> = () => {
  const { queryPagination, paginationKey, fields } = PRODUCTION_ORDER_POSITION_LIST_CONFIG;
  const relations = getRelationsNode(getProductionOrderPositionStandaloneColumns());
  return queryPaginate<ProductionPlanningProductionOrderPosition>(
    queryPagination,
    paginationKey,
    fields,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
};

export const productionOrderPositionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const productionOrderPositionDetailResolver: ResolveFn<
  ProductionPlanningProductionOrderPosition | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PRODUCTION_ORDER_POSITION_DETAIL_CONFIG;
  return queryFindById<ProductionPlanningProductionOrderPosition>(
    queryObject,
    objectKey,
    id,
    fields,
  );
};
