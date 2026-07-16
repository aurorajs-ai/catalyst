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
  type ProductionPlanningProcess,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { PROCESS_LIST_CONFIG } from '../../process';
import { PRODUCTION_CENTER_LIST_CONFIG } from '../../production-center';
import { ROOM_LIST_CONFIG } from '../../room';
import { getEquipmentStandaloneColumns } from '../equipment.columns';
import { EQUIPMENT_DETAIL_CONFIG } from './equipment.detail-config';
import { EQUIPMENT_LIST_CONFIG } from './equipment.list-config';
export const equipmentListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningEquipment>;
  processOptions: ProductionPlanningProcess[];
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
      constraint: { relations: { processes: true } },
    },
  );
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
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
    processOptions: processOptions$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};

export const equipmentNewResolver: ResolveFn<{
  processOptions: ProductionPlanningProcess[];
  productionCenterOptions: ProductionPlanningProductionCenter[];
  roomOptions: ProductionPlanningRoom[];
}> = () => {
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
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
    processOptions: processOptions$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};

export const equipmentDetailResolver: ResolveFn<
  {
    item: ProductionPlanningEquipment | null;
    processOptions: ProductionPlanningProcess[];
    productionCenterOptions: ProductionPlanningProductionCenter[];
    roomOptions: ProductionPlanningRoom[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = EQUIPMENT_DETAIL_CONFIG;
  const item$ = queryFindById<ProductionPlanningEquipment>(queryObject, objectKey, id, fields, {
    constraint: { relations: { processes: true } },
  });
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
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
    item: item$,
    processOptions: processOptions$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};
