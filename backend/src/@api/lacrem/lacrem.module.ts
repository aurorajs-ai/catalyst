/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem
 */
import { LacremHandlers, LacremRepositories, LacremServices } from '@app/lacrem/index.js';
import { boundedContexts, permissions } from '@app/lacrem/lacrem.seed.js';
import {
  LacremDatasphereService,
  LacremPushService,
  LacremSapAuthService,
  LacremShipmentSyncService,
  LacremStockScheduler,
} from '@app/lacrem/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { LacremShipmentApiControllers, LacremShipmentApiResolvers } from './shipment/index.js';

@Module({
  imports: [SharedModule, ScheduleModule.forRoot()],
  controllers: [...LacremShipmentApiControllers],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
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
