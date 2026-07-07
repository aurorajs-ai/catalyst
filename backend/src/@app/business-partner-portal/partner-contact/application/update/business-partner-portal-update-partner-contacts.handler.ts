/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalGetPartnerContactsService,
  BusinessPartnerPortalUpdatePartnerContactsService,
} from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerContactsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdatePartnerContactsService,
    private readonly getService: BusinessPartnerPortalGetPartnerContactsService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerContact.updated')
  @ApplySchema(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
