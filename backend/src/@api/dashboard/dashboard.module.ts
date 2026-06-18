/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard
 */
import {
  DashboardHandlers,
  DashboardModels,
  DashboardRepositories,
  DashboardServices,
} from '@app/dashboard';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { DashboardSeeder } from './dashboard.seeder';
import { DashboardLayoutApiControllers, DashboardLayoutApiResolvers } from './layout';
import { DashboardLayoutItemApiControllers, DashboardLayoutItemApiResolvers } from './layout-item';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...DashboardModels])],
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
