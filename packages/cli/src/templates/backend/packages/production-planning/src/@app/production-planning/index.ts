import {
  ProductionPlanningAccountProductionOrderPositionHandlers,
  ProductionPlanningAccountProductionOrderPositionServices,
  ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
} from './account-production-order-position/index.js';
import {
  ProductionPlanningDrizzleEquipmentFormatRepository,
  ProductionPlanningEquipmentFormatHandlers,
  ProductionPlanningEquipmentFormatServices,
} from './equipment-format/index.js';
import {
  ProductionPlanningDrizzleEquipmentProcessRepository,
  ProductionPlanningEquipmentProcessHandlers,
  ProductionPlanningEquipmentProcessServices,
} from './equipment-process/index.js';
import {
  ProductionPlanningDrizzleEquipmentRepository,
  ProductionPlanningEquipmentHandlers,
  ProductionPlanningEquipmentServices,
} from './equipment/index.js';
import {
  ProductionPlanningDrizzleIssueTypeRepository,
  ProductionPlanningIssueTypeHandlers,
  ProductionPlanningIssueTypeServices,
} from './issue-type/index.js';
import {
  ProductionPlanningDrizzleProcessRepository,
  ProductionPlanningProcessHandlers,
  ProductionPlanningProcessServices,
} from './process/index.js';
import {
  ProductionPlanningDrizzleProductRepository,
  ProductionPlanningProductHandlers,
  ProductionPlanningProductServices,
} from './product/index.js';
import {
  ProductionPlanningDrizzleProductionCenterRepository,
  ProductionPlanningProductionCenterHandlers,
  ProductionPlanningProductionCenterServices,
} from './production-center/index.js';
import {
  ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ProductionPlanningProductionOrderHeaderHandlers,
  ProductionPlanningProductionOrderHeaderServices,
} from './production-order-header/index.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ProductionPlanningProductionOrderPositionEventHandlers,
  ProductionPlanningProductionOrderPositionEventServices,
} from './production-order-position-event/index.js';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  ProductionPlanningProductionOrderPositionHandlers,
  ProductionPlanningProductionOrderPositionServices,
} from './production-order-position/index.js';
import {
  ProductionPlanningDrizzleRoomRepository,
  ProductionPlanningRoomHandlers,
  ProductionPlanningRoomServices,
} from './room/index.js';

/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
export const ProductionPlanningHandlers = [
  ...ProductionPlanningProductionCenterHandlers,
  ...ProductionPlanningRoomHandlers,
  ...ProductionPlanningProductHandlers,
  ...ProductionPlanningProcessHandlers,
  ...ProductionPlanningIssueTypeHandlers,
  ...ProductionPlanningEquipmentHandlers,
  ...ProductionPlanningEquipmentFormatHandlers,
  ...ProductionPlanningProductionOrderHeaderHandlers,
  ...ProductionPlanningProductionOrderPositionHandlers,
  ...ProductionPlanningAccountProductionOrderPositionHandlers,
  ...ProductionPlanningProductionOrderPositionEventHandlers,
  ...ProductionPlanningEquipmentProcessHandlers,
];
export const ProductionPlanningServices = [
  ...ProductionPlanningProductionCenterServices,
  ...ProductionPlanningRoomServices,
  ...ProductionPlanningProductServices,
  ...ProductionPlanningProcessServices,
  ...ProductionPlanningIssueTypeServices,
  ...ProductionPlanningEquipmentServices,
  ...ProductionPlanningEquipmentFormatServices,
  ...ProductionPlanningProductionOrderHeaderServices,
  ...ProductionPlanningProductionOrderPositionServices,
  ...ProductionPlanningAccountProductionOrderPositionServices,
  ...ProductionPlanningProductionOrderPositionEventServices,
  ...ProductionPlanningEquipmentProcessServices,
];
export const ProductionPlanningRepositories = [
  ProductionPlanningDrizzleProductionCenterRepository,
  ProductionPlanningDrizzleRoomRepository,
  ProductionPlanningDrizzleProductRepository,
  ProductionPlanningDrizzleProcessRepository,
  ProductionPlanningDrizzleIssueTypeRepository,
  ProductionPlanningDrizzleEquipmentRepository,
  ProductionPlanningDrizzleEquipmentFormatRepository,
  ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
  ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ProductionPlanningDrizzleEquipmentProcessRepository,
];
