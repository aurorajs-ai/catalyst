/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
  IamAccount,
} from '@api/graphql';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service';
import { BusinessPartnerPortalUpdatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service';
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
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
