/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem
 */
import { LacremHandlers, LacremRepositories, LacremServices } from '@app/lacrem/index.js';
import {
  LacremDatasphereService,
  LacremPushService,
  LacremSapAuthService,
  LacremShipmentSyncService,
  LacremStockScheduler,
} from '@app/lacrem/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { LacremSeeder } from './lacrem.seeder.js';
import { LacremShipmentApiControllers, LacremShipmentApiResolvers } from './shipment/index.js';

@Module({
  imports: [SharedModule, ScheduleModule.forRoot()],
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
