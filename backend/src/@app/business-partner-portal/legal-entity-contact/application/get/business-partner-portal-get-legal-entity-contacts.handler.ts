/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/get/business-partner-portal-get-legal-entity-contacts.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetLegalEntityContactsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetLegalEntityContactsService) {}

  @Format(BusinessPartnerPortalLegalEntityContactFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
