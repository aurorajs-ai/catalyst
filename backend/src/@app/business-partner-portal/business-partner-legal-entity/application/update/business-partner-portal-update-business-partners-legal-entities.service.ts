/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
