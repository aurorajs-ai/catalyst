/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard
 */
import {
  DashboardHandlers,
  DashboardRepositories,
  DashboardServices,
} from '@app/dashboard/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import { DashboardSeeder } from './dashboard.seeder.js';
import {
  DashboardLayoutItemApiControllers,
  DashboardLayoutItemApiResolvers,
} from './layout-item/index.js';
import { DashboardLayoutApiControllers, DashboardLayoutApiResolvers } from './layout/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...DashboardLayoutApiControllers, ...DashboardLayoutItemApiControllers],
  providers: [
    DashboardSeeder,
    ...DashboardHandlers,
    ...DashboardServices,
    ...DashboardRepositories,
    ...DashboardLayoutApiResolvers,
    ...DashboardLayoutItemApiResolvers,
  ],
})
export class DashboardModule {}
