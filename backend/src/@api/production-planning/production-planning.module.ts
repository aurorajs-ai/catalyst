/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import {
  ProductionPlanningHandlers,
  ProductionPlanningRepositories,
  ProductionPlanningServices,
} from '@app/production-planning';
import { AuthenticationModule } from '@aurora/modules';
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
  ProductionPlanningEquipmentProcessApiControllers,
  ProductionPlanningEquipmentProcessApiResolvers,
} from './equipment-process';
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
  ProductionPlanningProductionDashboardGateways,
  ProductionPlanningProductionDashboardSubscribers,
} from './production-dashboard';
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
import { ProductionPlanningSeeder } from './production-planning.seeder';
import { ProductionPlanningRoomApiControllers, ProductionPlanningRoomApiResolvers } from './room';

@Module({
  // AuthenticationModule: direct import (same pattern as OAuthModule) so the
  // production-dashboard gateway can @Inject(HUB_SESSION_MANAGER). BridgesModule must NOT
  // re-export this token — a NestJS module can only export providers it registers itself,
  // and per HR-BRIDGES-001 its export surface is restricted to bridge tokens it provides.
  imports: [SharedModule, AuthenticationModule],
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
    ...ProductionPlanningEquipmentProcessApiControllers,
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
    ...ProductionPlanningEquipmentProcessApiResolvers,
  ],
})
export class ProductionPlanningModule {}
