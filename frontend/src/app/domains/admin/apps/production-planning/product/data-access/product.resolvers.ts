/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ProductionPlanningProduct } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { PRODUCT_DETAIL_CONFIG } from './product.detail-config';
import { PRODUCT_LIST_CONFIG } from './product.list-config';
export const productListResolver: ResolveFn<DataTableData<ProductionPlanningProduct>> = () => {
  const { queryPagination, paginationKey } = PRODUCT_LIST_CONFIG;
  return queryPaginate<ProductionPlanningProduct>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const productNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const productDetailResolver: ResolveFn<ProductionPlanningProduct | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PRODUCT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningProduct | null),
  );
};
