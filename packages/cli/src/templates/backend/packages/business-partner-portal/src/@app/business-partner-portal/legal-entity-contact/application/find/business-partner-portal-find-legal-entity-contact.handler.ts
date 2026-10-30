/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-contact.aurora.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityContactService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityContactHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindLegalEntityContactService) {}

  @Format(BusinessPartnerPortalLegalEntityContactFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    const legalEntityContact = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!legalEntityContact) {
      throw new NotFoundException(`BusinessPartnerPortalLegalEntityContact not found`);
    }

    return legalEntityContact;
  }
}
