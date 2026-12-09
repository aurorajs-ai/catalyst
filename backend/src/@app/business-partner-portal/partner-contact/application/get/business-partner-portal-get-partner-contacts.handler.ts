/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPartnerContactsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPartnerContactsService) {}

  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
