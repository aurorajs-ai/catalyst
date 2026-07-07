/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact } from '@api/graphql';
import { BusinessPartnerPortalFindPartnerContactService } from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerContactHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPartnerContactService) {}

  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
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
