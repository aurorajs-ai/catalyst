/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityContactByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityContactByIdService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityContactFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    const legalEntityContact = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!legalEntityContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntityContact with id: ${id}, not found`,
      );
    }

    return legalEntityContact;
  }
}
