/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleBusinessPartnerRepository } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    const businessPartner = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return businessPartner;
  }
}
