/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalDrizzlePartnerContactRepository } from '@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePartnerContactByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerContactRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const partnerContact = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(partnerContact.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
