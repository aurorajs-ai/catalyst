/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalPartnerContact } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerContactRepository } from '@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePartnerContactsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerContactRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalPartnerContact>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
