/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import {
  ProductionPlanningHandlers,
  ProductionPlanningRepositories,
  ProductionPlanningServices,
} from '@app/production-planning';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import {
  ProductionPlanningAccountProductionOrderPositionApiControllers,
  ProductionPlanningAccountProductionOrderPositionApiResolvers,
} from './account-production-order-position';
import {
  ProductionPlanningEquipmentApiControllers,
  ProductionPlanningEquipmentApiResolvers,
} from './equipment';
import {
  ProductionPlanningEquipmentFormatApiControllers,
  ProductionPlanningEquipmentFormatApiResolvers,
} from './equipment-format';
import {
  ProductionPlanningIssueTypeApiControllers,
  ProductionPlanningIssueTypeApiResolvers,
} from './issue-type';
import {
  ProductionPlanningProcessApiControllers,
  ProductionPlanningProcessApiResolvers,
} from './process';
import {
  ProductionPlanningProductApiControllers,
  ProductionPlanningProductApiResolvers,
} from './product';
import {
  ProductionPlanningProductionCenterApiControllers,
  ProductionPlanningProductionCenterApiResolvers,
} from './production-center';
import {
  ProductionPlanningProductionOrderHeaderApiControllers,
  ProductionPlanningProductionOrderHeaderApiResolvers,
} from './production-order-header';
import {
  ProductionPlanningProductionOrderPositionApiControllers,
  ProductionPlanningProductionOrderPositionApiResolvers,
} from './production-order-position';
import {
  ProductionPlanningProductionOrderPositionEventApiControllers,
  ProductionPlanningProductionOrderPositionEventApiResolvers,
} from './production-order-position-event';
import {
  ProductionPlanningProductionDashboardGateways,
  ProductionPlanningProductionDashboardSubscribers,
} from './production-dashboard';
import { ProductionPlanningSeeder } from './production-planning.seeder';
import { ProductionPlanningRoomApiControllers, ProductionPlanningRoomApiResolvers } from './room';

@Module({
  imports: [SharedModule],
  controllers: [
    ...ProductionPlanningProductionCenterApiControllers,
    ...ProductionPlanningRoomApiControllers,
    ...ProductionPlanningProductApiControllers,
    ...ProductionPlanningProcessApiControllers,
    ...ProductionPlanningIssueTypeApiControllers,
    ...ProductionPlanningEquipmentApiControllers,
    ...ProductionPlanningEquipmentFormatApiControllers,
    ...ProductionPlanningProductionOrderHeaderApiControllers,
    ...ProductionPlanningProductionOrderPositionApiControllers,
    ...ProductionPlanningAccountProductionOrderPositionApiControllers,
    ...ProductionPlanningProductionOrderPositionEventApiControllers,
  ],
  providers: [
    ProductionPlanningSeeder,
    ...ProductionPlanningHandlers,
    ...ProductionPlanningServices,
    ...ProductionPlanningRepositories,
    ...ProductionPlanningProductionDashboardGateways,
    ...ProductionPlanningProductionDashboardSubscribers,
    ...ProductionPlanningProductionCenterApiResolvers,
    ...ProductionPlanningRoomApiResolvers,
    ...ProductionPlanningProductApiResolvers,
    ...ProductionPlanningProcessApiResolvers,
    ...ProductionPlanningIssueTypeApiResolvers,
    ...ProductionPlanningEquipmentApiResolvers,
    ...ProductionPlanningEquipmentFormatApiResolvers,
    ...ProductionPlanningProductionOrderHeaderApiResolvers,
    ...ProductionPlanningProductionOrderPositionApiResolvers,
    ...ProductionPlanningAccountProductionOrderPositionApiResolvers,
    ...ProductionPlanningProductionOrderPositionEventApiResolvers,
  ],
})
export class ProductionPlanningModule {}
