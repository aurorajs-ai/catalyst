/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem
 */
import { LacremHandlers, LacremModels, LacremRepositories, LacremServices } from '@app/lacrem';
import {
  LacremDatasphereService,
  LacremPushService,
  LacremSapAuthService,
  LacremShipmentSyncService,
  LacremStockScheduler,
} from '@app/lacrem/shared';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SequelizeModule } from '@nestjs/sequelize';
import { LacremSeeder } from './lacrem.seeder';
import { LacremShipmentApiControllers, LacremShipmentApiResolvers } from './shipment';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...LacremModels]), ScheduleModule.forRoot()],
  controllers: [...LacremShipmentApiControllers],
  providers: [
    LacremSeeder,
    ...LacremHandlers,
    ...LacremServices,
    ...LacremRepositories,
    ...LacremShipmentApiResolvers,
    // Manually maintained — lacrem stock-sync flow
    LacremSapAuthService,
    LacremDatasphereService,
    LacremPushService,
    LacremShipmentSyncService,
    LacremStockScheduler,
  ],
})
export class LacremModule {}
