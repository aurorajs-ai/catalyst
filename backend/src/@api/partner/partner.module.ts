/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
import { PartnerHandlers, PartnerModels, PartnerRepositories, PartnerServices } from '@app/partner';
import { SharedModule } from '@aurora/shared.module';
import { BusinessPartnerProjectorAdapter } from '@bridges/partner/partner-replica/adapters';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import {
  PartnerPartnerReplicaApiControllers,
  PartnerPartnerReplicaApiResolvers,
} from './partner-replica';
import { PartnerSeeder } from './partner.seeder';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...PartnerModels])],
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
