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
import { forkJoin, map } from 'rxjs';
import { PROCESS_LIST_CONFIG } from '../../process';
import { PRODUCTION_CENTER_LIST_CONFIG } from '../../production-center';
import { ROOM_LIST_CONFIG } from '../../room';
import { getEquipmentStandaloneColumns } from '../equipment.columns';
import { EQUIPMENT_DETAIL_CONFIG } from './equipment.detail-config';
import { EQUIPMENT_LIST_CONFIG } from './equipment.list-config';

/* #region AI customizations */
// A process with isEquipmentRequired = false is performed without equipment (PRD), so it is
// never offered as a process an equipment can cover.
const EQUIPMENT_PROCESS_OPTIONS_QUERY = {
  where: { isEquipmentRequired: { eq: true } },
  order: buildSortOrder([]),
};
/* #endregion AI customizations */

export const equipmentListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningEquipment>;
  processOptions: ProductionPlanningProcess[];
  productionCenterOptions: ProductionPlanningProductionCenter[];
  roomOptions: ProductionPlanningRoom[];
}> = () => {
  const { queryPagination, paginationKey } = EQUIPMENT_LIST_CONFIG;
  const relations = getRelationsNode(getEquipmentStandaloneColumns());
  const pagination$ = queryPaginate<ProductionPlanningEquipment>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
    constraint: { relations: { processes: true } },
  });
  /* #region AI customizations */
  const processOptions$ = queryGet(PROCESS_LIST_CONFIG.queryGet, PROCESS_LIST_CONFIG.getKey, {
    query: EQUIPMENT_PROCESS_OPTIONS_QUERY,
  }).pipe(map((rows) => rows as ProductionPlanningProcess[]));
  /* #endregion AI customizations */
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const roomOptions$ = queryGet(ROOM_LIST_CONFIG.queryGet, ROOM_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningRoom[]));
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
  /* #region AI customizations */
  const processOptions$ = queryGet(PROCESS_LIST_CONFIG.queryGet, PROCESS_LIST_CONFIG.getKey, {
    query: EQUIPMENT_PROCESS_OPTIONS_QUERY,
  }).pipe(map((rows) => rows as ProductionPlanningProcess[]));
  /* #endregion AI customizations */
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const roomOptions$ = queryGet(ROOM_LIST_CONFIG.queryGet, ROOM_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningRoom[]));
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
  const { queryObject, objectKey } = EQUIPMENT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { processes: true } },
  }).pipe(map((item) => (item ?? null) as ProductionPlanningEquipment | null));
  /* #region AI customizations */
  const processOptions$ = queryGet(PROCESS_LIST_CONFIG.queryGet, PROCESS_LIST_CONFIG.getKey, {
    query: EQUIPMENT_PROCESS_OPTIONS_QUERY,
  }).pipe(map((rows) => rows as ProductionPlanningProcess[]));
  /* #endregion AI customizations */
  const productionCenterOptions$ = queryGet(
    PRODUCTION_CENTER_LIST_CONFIG.queryGet,
    PRODUCTION_CENTER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as ProductionPlanningProductionCenter[]));
  const roomOptions$ = queryGet(ROOM_LIST_CONFIG.queryGet, ROOM_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as ProductionPlanningRoom[]));
  return forkJoin({
    item: item$,
    processOptions: processOptions$,
    productionCenterOptions: productionCenterOptions$,
    roomOptions: roomOptions$,
  });
};
