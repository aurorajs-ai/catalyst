/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import {
  ProductionPlanningHandlers,
  ProductionPlanningRepositories,
  ProductionPlanningServices,
} from '@app/production-planning/index.js';
import { AuthenticationModule } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import {
  ProductionPlanningAccountProductionOrderPositionApiControllers,
  ProductionPlanningAccountProductionOrderPositionApiResolvers,
} from './account-production-order-position/index.js';
import {
  ProductionPlanningEquipmentFormatApiControllers,
  ProductionPlanningEquipmentFormatApiResolvers,
} from './equipment-format/index.js';
import {
  ProductionPlanningEquipmentProcessApiControllers,
  ProductionPlanningEquipmentProcessApiResolvers,
} from './equipment-process/index.js';
import {
  ProductionPlanningEquipmentApiControllers,
  ProductionPlanningEquipmentApiResolvers,
} from './equipment/index.js';
import {
  ProductionPlanningIssueTypeApiControllers,
  ProductionPlanningIssueTypeApiResolvers,
} from './issue-type/index.js';
import {
  ProductionPlanningProcessApiControllers,
  ProductionPlanningProcessApiResolvers,
} from './process/index.js';
import {
  ProductionPlanningProductApiControllers,
  ProductionPlanningProductApiResolvers,
} from './product/index.js';
import {
  ProductionPlanningProductionCenterApiControllers,
  ProductionPlanningProductionCenterApiResolvers,
} from './production-center/index.js';
import {
  ProductionPlanningProductionDashboardGateways,
  ProductionPlanningProductionDashboardSubscribers,
} from './production-dashboard/index.js';
import {
  ProductionPlanningProductionOrderHeaderApiControllers,
  ProductionPlanningProductionOrderHeaderApiResolvers,
} from './production-order-header/index.js';
import {
  ProductionPlanningProductionOrderPositionEventApiControllers,
  ProductionPlanningProductionOrderPositionEventApiResolvers,
} from './production-order-position-event/index.js';
import {
  ProductionPlanningProductionOrderPositionApiControllers,
  ProductionPlanningProductionOrderPositionApiResolvers,
} from './production-order-position/index.js';
import { ProductionPlanningSeeder } from './production-planning.seeder.js';
import {
  ProductionPlanningRoomApiControllers,
  ProductionPlanningRoomApiResolvers,
} from './room/index.js';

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
