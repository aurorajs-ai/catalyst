import {
  ProductionPlanningAccountProductionOrderPositionHandlers,
  ProductionPlanningAccountProductionOrderPositionServices,
  ProductionPlanningDrizzleAccountProductionOrderPositionRepository,
} from './account-production-order-position';
import {
  ProductionPlanningDrizzleEquipmentRepository,
  ProductionPlanningEquipmentHandlers,
  ProductionPlanningEquipmentServices,
} from './equipment';
import {
  ProductionPlanningDrizzleEquipmentFormatRepository,
  ProductionPlanningEquipmentFormatHandlers,
  ProductionPlanningEquipmentFormatServices,
} from './equipment-format';
import {
  ProductionPlanningDrizzleEquipmentProcessRepository,
  ProductionPlanningEquipmentProcessHandlers,
  ProductionPlanningEquipmentProcessServices,
} from './equipment-process';
import {
  ProductionPlanningDrizzleIssueTypeRepository,
  ProductionPlanningIssueTypeHandlers,
  ProductionPlanningIssueTypeServices,
} from './issue-type';
import {
  ProductionPlanningDrizzleProcessRepository,
  ProductionPlanningProcessHandlers,
  ProductionPlanningProcessServices,
} from './process';
import {
  ProductionPlanningDrizzleProductRepository,
  ProductionPlanningProductHandlers,
  ProductionPlanningProductServices,
} from './product';
import {
  ProductionPlanningDrizzleProductionCenterRepository,
  ProductionPlanningProductionCenterHandlers,
  ProductionPlanningProductionCenterServices,
} from './production-center';
import {
  ProductionPlanningDrizzleProductionOrderHeaderRepository,
  ProductionPlanningProductionOrderHeaderHandlers,
  ProductionPlanningProductionOrderHeaderServices,
} from './production-order-header';
import {
  ProductionPlanningDrizzleProductionOrderPositionRepository,
  ProductionPlanningProductionOrderPositionHandlers,
  ProductionPlanningProductionOrderPositionServices,
} from './production-order-position';
import {
  ProductionPlanningDrizzleProductionOrderPositionEventRepository,
  ProductionPlanningProductionOrderPositionEventHandlers,
  ProductionPlanningProductionOrderPositionEventServices,
} from './production-order-position-event';
import {
  ProductionPlanningDrizzleRoomRepository,
  ProductionPlanningRoomHandlers,
  ProductionPlanningRoomServices,
} from './room';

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
