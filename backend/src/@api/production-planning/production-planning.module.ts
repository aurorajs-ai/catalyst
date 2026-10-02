/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - ReportEngineModule.forFeature([productionPerformanceCube]): contributes
 *     production-planning's report cube to the single registry owned by
 *     `@api/reporting/reporting.module.ts`'s `forRoot()` (design D13/D14). The cube
 *     lives in `@app/production-planning/shared/cubes/` — the BC that owns its fact
 *     table (`production_planning_production_order_position_event`) — NOT in
 *     reporting. production-planning has no DI relationship with reporting's module:
 *     `ReportRegistry` finds this contribution via discovery. If this import is ever
 *     removed, `production-performance`'s report rows are deleted as orphans at the
 *     next boot (see `ReportingSystemReportLoaderService`).
 */
import {
  ProductionPlanningHandlers,
  ProductionPlanningRepositories,
  ProductionPlanningServices,
} from '@app/production-planning/index.js';
import { boundedContexts, permissions } from '@app/production-planning/production-planning.seed.js';
import { productionPerformanceCube } from '@app/production-planning/shared/index.js';
import { AuthenticationModule, ReportEngineModule } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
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
  // and per HR-BRIDGES-002 its export surface is restricted to bridge tokens it provides.
  imports: [
    SharedModule,
    AuthenticationModule,
    ReportEngineModule.forFeature([productionPerformanceCube]),
  ],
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
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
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
