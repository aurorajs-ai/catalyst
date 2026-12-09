/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalCreateExtractionFieldInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleExtractionFieldRepository } from '@app/business-partner-portal/extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-field.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateExtractionFieldsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleExtractionFieldRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateExtractionFieldInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
