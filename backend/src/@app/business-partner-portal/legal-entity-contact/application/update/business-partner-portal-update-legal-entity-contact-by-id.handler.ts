/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/update/business-partner-portal-update-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid } from '@app/business-partner-portal/legal-entity-contact/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateLegalEntityContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityContact.updated')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityContactFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    const legalEntityContact = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntityContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntityContact with id: ${payload.id}, not found`,
      );
    }

    // Closed notice-type catalog (PRD F13): only checked when the client actually sends the key —
    // an omitted key keeps the persisted value untouched, so there is nothing new to validate.
    if ('notificationTypes' in payload) {
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(
        payload.notificationTypes,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, legalEntityContact);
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
