/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalCreatePartnerExtractionFieldInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository } from '@app/business-partner-portal/partner-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-partner-extraction-field.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePartnerExtractionFieldService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreatePartnerExtractionFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
