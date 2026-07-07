/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact } from '@api/graphql';
import {
  BusinessPartnerPortalDeletePartnerContactByIdService,
  BusinessPartnerPortalFindPartnerContactByIdService,
} from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePartnerContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePartnerContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.deleted')
  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerContact with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return partnerContact;
  }
}
