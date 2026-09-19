/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
import { PartnerHandlers, PartnerRepositories, PartnerServices } from '@app/partner/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BusinessPartnerProjectorAdapter } from '@bridges/partner/partner-replica/adapters/index.js';
import { Module } from '@nestjs/common';
import {
  PartnerPartnerReplicaApiControllers,
  PartnerPartnerReplicaApiResolvers,
} from './partner-replica/index.js';
import { PartnerSeeder } from './partner.seeder.js';

@Module({
  imports: [SharedModule],
  controllers: [...PartnerPartnerReplicaApiControllers],
  providers: [
    PartnerSeeder,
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
