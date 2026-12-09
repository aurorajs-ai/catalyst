/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalCreateLegalEntityContactInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityContactRepository } from '@app/business-partner-portal/legal-entity-contact/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityContactService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateLegalEntityContactInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
