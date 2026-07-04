/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard
 */
import { DashboardHandlers, DashboardRepositories, DashboardServices } from '@app/dashboard';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { DashboardSeeder } from './dashboard.seeder';
import { DashboardLayoutApiControllers, DashboardLayoutApiResolvers } from './layout';
import { DashboardLayoutItemApiControllers, DashboardLayoutItemApiResolvers } from './layout-item';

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
