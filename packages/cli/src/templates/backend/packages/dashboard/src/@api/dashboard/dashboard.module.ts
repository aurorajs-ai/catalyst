/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard
 */
import { boundedContexts, permissions } from '@app/dashboard/dashboard.seed.js';
import {
  DashboardHandlers,
  DashboardRepositories,
  DashboardServices,
} from '@app/dashboard/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  DashboardLayoutItemApiControllers,
  DashboardLayoutItemApiResolvers,
} from './layout-item/index.js';
import { DashboardLayoutApiControllers, DashboardLayoutApiResolvers } from './layout/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...DashboardLayoutApiControllers, ...DashboardLayoutItemApiControllers],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ...DashboardHandlers,
    ...DashboardServices,
    ...DashboardRepositories,
    ...DashboardLayoutApiResolvers,
    ...DashboardLayoutItemApiResolvers,
  ],
})
export class DashboardModule {}
