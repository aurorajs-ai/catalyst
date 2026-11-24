/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityExtractionFieldService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
