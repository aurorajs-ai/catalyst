/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerContactByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
  ) {}

  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    account: IamAccount,
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerContact with id: ${id}, not found`);
    }

    return partnerContact;
  }
}
