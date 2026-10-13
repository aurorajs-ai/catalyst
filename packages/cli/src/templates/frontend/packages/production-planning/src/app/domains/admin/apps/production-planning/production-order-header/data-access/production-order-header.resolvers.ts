/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { PRODUCT_LIST_CONFIG } from '../../product';
import { PRODUCTION_CENTER_LIST_CONFIG } from '../../production-center';
import { getProductionOrderHeaderStandaloneColumns } from '../production-order-header.columns';
import { PRODUCTION_ORDER_HEADER_DETAIL_CONFIG } from './production-order-header.detail-config';
import { PRODUCTION_ORDER_HEADER_LIST_CONFIG } from './production-order-header.list-config';
export const productionOrderHeaderListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningProductionOrderHeader>;
  productionCenterOptions: ProductionPlanningProductionCenter[];
  productOptions: ProductionPlanningProduct[];
}> = () => {
  const { queryPagination, paginationKey } = PRODUCTION_ORDER_HEADER_LIST_CONFIG;
  const relations = getRelationsNode(getProductionOrderHeaderStandaloneColumns());
  const pagination$ = queryPaginate<ProductionPlanningProductionOrderHeader>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const productOptions$ = queryGet(PRODUCT_LIST_CONFIG.queryGet, PRODUCT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningProduct[]));
  return forkJoin({
    pagination: pagination$,
    productionCenterOptions: productionCenterOptions$,
    productOptions: productOptions$,
  });
};

export const productionOrderHeaderNewResolver: ResolveFn<{
  productionCenterOptions: ProductionPlanningProductionCenter[];
  productOptions: ProductionPlanningProduct[];
}> = () => {
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const productOptions$ = queryGet(PRODUCT_LIST_CONFIG.queryGet, PRODUCT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningProduct[]));
  return forkJoin({
    productionCenterOptions: productionCenterOptions$,
    productOptions: productOptions$,
  });
};

export const productionOrderHeaderDetailResolver: ResolveFn<
  {
    item: ProductionPlanningProductionOrderHeader | null;
    productionCenterOptions: ProductionPlanningProductionCenter[];
    productOptions: ProductionPlanningProduct[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PRODUCTION_ORDER_HEADER_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningProductionOrderHeader | null),
  );
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const productOptions$ = queryGet(PRODUCT_LIST_CONFIG.queryGet, PRODUCT_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningProduct[]));
  return forkJoin({
    item: item$,
    productionCenterOptions: productionCenterOptions$,
    productOptions: productOptions$,
  });
};
