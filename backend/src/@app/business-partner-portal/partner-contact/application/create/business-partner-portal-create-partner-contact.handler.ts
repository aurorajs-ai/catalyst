/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
} from '@api/graphql';
import {
  BusinessPartnerPortalCreatePartnerContactService,
  BusinessPartnerPortalFindPartnerContactByIdService,
} from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePartnerContactHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePartnerContactService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.created')
  @ApplySchema(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    payload: BusinessPartnerPortalCreatePartnerContactInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
