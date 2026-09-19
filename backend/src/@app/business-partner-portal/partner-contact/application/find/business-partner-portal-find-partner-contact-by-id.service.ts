/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerContactRepository } from '@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerContactByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerContactRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return partnerContact;
  }
}
