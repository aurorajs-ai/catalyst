/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalCreateExtractionTemplateFieldInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository } from '@app/business-partner-portal/extraction-template-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-template-field.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateExtractionTemplateFieldService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateExtractionTemplateFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
