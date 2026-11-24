/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityContactRepository } from '@app/business-partner-portal/legal-entity-contact/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateLegalEntityContactsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalLegalEntityContact>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
