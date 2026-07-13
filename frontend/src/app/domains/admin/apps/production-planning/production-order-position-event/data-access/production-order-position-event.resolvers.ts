/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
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
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { EQUIPMENT_LIST_CONFIG } from '../../equipment';
import { ISSUE_TYPE_LIST_CONFIG } from '../../issue-type';
import { PROCESS_LIST_CONFIG } from '../../process';
import { ROOM_LIST_CONFIG } from '../../room';
import { getProductionOrderPositionEventStandaloneColumns } from '../production-order-position-event.columns';
import { PRODUCTION_ORDER_POSITION_EVENT_DETAIL_CONFIG } from './production-order-position-event.detail-config';
import { PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG } from './production-order-position-event.list-config';
export const productionOrderPositionEventListResolver: ResolveFn<{
  pagination: DataTableData<ProductionPlanningProductionOrderPositionEvent>;
  processOptions: ProductionPlanningProcess[];
  roomOptions: ProductionPlanningRoom[];
  equipmentOptions: ProductionPlanningEquipment[];
  issueTypeOptions: ProductionPlanningIssueType[];
}> = () => {
  const { queryPagination, paginationKey, fields } = PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG;
  const relations = getRelationsNode(getProductionOrderPositionEventStandaloneColumns());
  const pagination$ = queryPaginate<ProductionPlanningProductionOrderPositionEvent>(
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
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const equipmentOptions$ = queryGet<ProductionPlanningEquipment>(
    EQUIPMENT_LIST_CONFIG.queryGet,
    EQUIPMENT_LIST_CONFIG.getKey,
    EQUIPMENT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const issueTypeOptions$ = queryGet<ProductionPlanningIssueType>(
    ISSUE_TYPE_LIST_CONFIG.queryGet,
    ISSUE_TYPE_LIST_CONFIG.getKey,
    ISSUE_TYPE_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    processOptions: processOptions$,
    roomOptions: roomOptions$,
    equipmentOptions: equipmentOptions$,
    issueTypeOptions: issueTypeOptions$,
  });
};

export const productionOrderPositionEventNewResolver: ResolveFn<{
  processOptions: ProductionPlanningProcess[];
  roomOptions: ProductionPlanningRoom[];
  equipmentOptions: ProductionPlanningEquipment[];
  issueTypeOptions: ProductionPlanningIssueType[];
}> = () => {
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const equipmentOptions$ = queryGet<ProductionPlanningEquipment>(
    EQUIPMENT_LIST_CONFIG.queryGet,
    EQUIPMENT_LIST_CONFIG.getKey,
    EQUIPMENT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const issueTypeOptions$ = queryGet<ProductionPlanningIssueType>(
    ISSUE_TYPE_LIST_CONFIG.queryGet,
    ISSUE_TYPE_LIST_CONFIG.getKey,
    ISSUE_TYPE_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    processOptions: processOptions$,
    roomOptions: roomOptions$,
    equipmentOptions: equipmentOptions$,
    issueTypeOptions: issueTypeOptions$,
  });
};

export const productionOrderPositionEventDetailResolver: ResolveFn<
  {
    item: ProductionPlanningProductionOrderPositionEvent | null;
    processOptions: ProductionPlanningProcess[];
    roomOptions: ProductionPlanningRoom[];
    equipmentOptions: ProductionPlanningEquipment[];
    issueTypeOptions: ProductionPlanningIssueType[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PRODUCTION_ORDER_POSITION_EVENT_DETAIL_CONFIG;
  const item$ = queryFindById<ProductionPlanningProductionOrderPositionEvent>(
    queryObject,
    objectKey,
    id,
    fields,
  );
  const processOptions$ = queryGet<ProductionPlanningProcess>(
    PROCESS_LIST_CONFIG.queryGet,
    PROCESS_LIST_CONFIG.getKey,
    PROCESS_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const roomOptions$ = queryGet<ProductionPlanningRoom>(
    ROOM_LIST_CONFIG.queryGet,
    ROOM_LIST_CONFIG.getKey,
    ROOM_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const equipmentOptions$ = queryGet<ProductionPlanningEquipment>(
    EQUIPMENT_LIST_CONFIG.queryGet,
    EQUIPMENT_LIST_CONFIG.getKey,
    EQUIPMENT_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const issueTypeOptions$ = queryGet<ProductionPlanningIssueType>(
    ISSUE_TYPE_LIST_CONFIG.queryGet,
    ISSUE_TYPE_LIST_CONFIG.getKey,
    ISSUE_TYPE_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    item: item$,
    processOptions: processOptions$,
    roomOptions: roomOptions$,
    equipmentOptions: equipmentOptions$,
    issueTypeOptions: issueTypeOptions$,
  });
};
