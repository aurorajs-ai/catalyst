/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalFindPartnerContactByIdService,
  BusinessPartnerPortalUpdatePartnerContactByIdService,
} from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePartnerContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.updated')
  @ApplySchema(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    const partnerContact = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!partnerContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerContact with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, partnerContact);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
