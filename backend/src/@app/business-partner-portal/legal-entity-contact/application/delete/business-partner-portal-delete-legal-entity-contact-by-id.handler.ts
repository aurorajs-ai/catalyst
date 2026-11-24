/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/delete/business-partner-portal-delete-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityContactByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteLegalEntityContactByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityContactByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityContact.deleted')
  @Format(BusinessPartnerPortalLegalEntityContactFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    const legalEntityContact = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!legalEntityContact) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntityContact with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return legalEntityContact;
  }
}
