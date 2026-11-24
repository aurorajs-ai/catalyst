/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityContactRepository } from '@app/business-partner-portal/legal-entity-contact/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetLegalEntityContactsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
