/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityContactRepository } from '@app/business-partner-portal/legal-entity-contact/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityContactByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    const legalEntityContact = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return legalEntityContact;
  }
}
