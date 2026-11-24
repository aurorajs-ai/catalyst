/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityContactInput,
  BusinessPartnerPortalLegalEntityContact,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityContactService } from '@app/business-partner-portal/legal-entity-contact/application/create/business-partner-portal-create-legal-entity-contact.service.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityContactHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateLegalEntityContactService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityContact.created')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityContactFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateLegalEntityContactInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    // Closed notice-type catalog (PRD F13): the array type handler validates array shape only,
    // never per-element enum membership, so this handler rejects the write by hand.
    businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(
      payload.notificationTypes,
    );

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
