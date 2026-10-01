/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
import { PartnerHandlers, PartnerRepositories, PartnerServices } from '@app/partner/index.js';
import { boundedContexts, permissions } from '@app/partner/partner.seed.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { BusinessPartnerProjectorAdapter } from '@bridges/partner/partner-replica/adapters/index.js';
import { Module } from '@nestjs/common';
import {
  PartnerPartnerReplicaApiControllers,
  PartnerPartnerReplicaApiResolvers,
} from './partner-replica/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...PartnerPartnerReplicaApiControllers],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ...PartnerHandlers,
    ...PartnerServices,
    ...PartnerRepositories,
    ...PartnerPartnerReplicaApiResolvers,
    // Cross-BC bridge adapter (zero-leak): registered here so its supplier-side
    // DI (PartnerUpsertPartnerReplicaService, PartnerUpdatePartnerReplicasService)
    // is satisfied without exporting those services.
    BusinessPartnerProjectorAdapter,
  ],
  exports: [
    // Exported so BridgesModule can wire SAP_EVENT_PROJECTOR_TOKEN via useExisting.
    BusinessPartnerProjectorAdapter,
  ],
})
export class PartnerModule {}
