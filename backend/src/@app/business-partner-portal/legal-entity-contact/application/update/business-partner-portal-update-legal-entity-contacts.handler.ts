/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalUpdateLegalEntityContactsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/get/business-partner-portal-get-legal-entity-contacts.service.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/update/business-partner-portal-update-legal-entity-contacts.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityContactsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateLegalEntityContactsService,
    private readonly getService: BusinessPartnerPortalGetLegalEntityContactsService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityContact.updated')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityContactFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityContactsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact[]> {
    // Closed notice-type catalog (PRD F13): only checked when the client actually sends the key —
    // an omitted key keeps every matched row's persisted value untouched.
    if ('notificationTypes' in payload) {
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(
        payload.notificationTypes,
      );
    }

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
