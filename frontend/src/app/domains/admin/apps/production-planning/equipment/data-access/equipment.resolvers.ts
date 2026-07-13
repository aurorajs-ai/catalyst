/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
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
  type ProductionPlanningEquipment,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { PRODUCTION_CENTER_LIST_CONFIG } from '../../production-center';
import { ROOM_LIST_CONFIG } from '../../room';
import { getEquipmentStandaloneColumns } from '../equipment.columns';
import { EQUIPMENT_DETAIL_CONFIG } from './equipment.detail-config';
import { EQUIPMENT_LIST_CONFIG } from './equipment.list-config';
export const equipmentListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningEquipment>;
  productionCenterOptions: ProductionPlanningProductionCenter[];
  roomOptions: ProductionPlanningRoom[];
}> = () => {
  const { queryPagination, paginationKey, fields } = EQUIPMENT_LIST_CONFIG;
  const relations = getRelationsNode(getEquipmentStandaloneColumns());
  const pagination$ = queryPaginate<ProductionPlanningEquipment>(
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
  const productionCenterOptions$ = queryGet<ProductionPlanningProductionCenter>(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    PRODUCTION_CENTER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};

export const equipmentNewResolver: ResolveFn<{
  productionCenterOptions: ProductionPlanningProductionCenter[];
  roomOptions: ProductionPlanningRoom[];
}> = () => {
  const productionCenterOptions$ = queryGet<ProductionPlanningProductionCenter>(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    PRODUCTION_CENTER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({ productionCenterOptions: productionCenterOptions$, roomOptions: roomOptions$ });
};

export const equipmentDetailResolver: ResolveFn<
  {
    item: ProductionPlanningEquipment | null;
    productionCenterOptions: ProductionPlanningProductionCenter[];
    roomOptions: ProductionPlanningRoom[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = EQUIPMENT_DETAIL_CONFIG;
  const item$ = queryFindById<ProductionPlanningEquipment>(queryObject, objectKey, id, fields);
  const productionCenterOptions$ = queryGet<ProductionPlanningProductionCenter>(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    PRODUCTION_CENTER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    item: item$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};
