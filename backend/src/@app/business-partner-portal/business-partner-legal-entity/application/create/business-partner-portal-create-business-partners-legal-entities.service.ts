/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
