/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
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
  type ProductionPlanningProductionCenter,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { PRODUCTION_CENTER_LIST_CONFIG } from '../../production-center';
import { getRoomStandaloneColumns } from '../room.columns';
import { ROOM_DETAIL_CONFIG } from './room.detail-config';
import { ROOM_LIST_CONFIG } from './room.list-config';
export const roomListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningRoom>;
  productionCenterOptions: ProductionPlanningProductionCenter[];
}> = () => {
  const { queryPagination, paginationKey } = ROOM_LIST_CONFIG;
  const relations = getRelationsNode(getRoomStandaloneColumns());
  const pagination$ = queryPaginate<ProductionPlanningRoom>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  return forkJoin({ pagination: pagination$, productionCenterOptions: productionCenterOptions$ });
};

export const roomNewResolver: ResolveFn<{
  productionCenterOptions: ProductionPlanningProductionCenter[];
}> = () => {
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  return forkJoin({ productionCenterOptions: productionCenterOptions$ });
};

export const roomDetailResolver: ResolveFn<
  {
    item: ProductionPlanningRoom | null;
    productionCenterOptions: ProductionPlanningProductionCenter[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ROOM_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ProductionPlanningRoom | null),
  );
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  return forkJoin({ item: item$, productionCenterOptions: productionCenterOptions$ });
};
