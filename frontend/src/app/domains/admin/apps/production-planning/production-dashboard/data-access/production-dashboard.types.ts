import type {
  ProductionPlanningProcess,
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningRoom,
} from '@src/src/app/aurora.types';

/** Position as pushed by the gateway (`positions:initial` / `positions:refresh`). */
export type DashboardPosition = ProductionPlanningProductionOrderPosition;

export type DashboardPositionEvent = ProductionPlanningProductionOrderPositionEvent;

export type DashboardRoom = Pick<ProductionPlanningRoom, 'id' | 'name'>;

export type DashboardProcess = Pick<
  ProductionPlanningProcess,
  'id' | 'name' | 'isWeightRequired' | 'isEquipmentRequired'
>;

export interface ProductionDashboardResolvedData {
  rooms: DashboardRoom[];
}
