/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerContactService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerContactHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPartnerContactService) {}

  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerContact not found`);
    }

    return partnerContact;
  }
}
