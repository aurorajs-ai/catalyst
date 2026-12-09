/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    const businessPartnerLegalEntity = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return businessPartnerLegalEntity;
  }
}
