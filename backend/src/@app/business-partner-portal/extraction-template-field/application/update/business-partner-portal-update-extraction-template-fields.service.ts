/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalUpdateExtractionTemplateFieldsInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository } from '@app/business-partner-portal/extraction-template-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-template-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateExtractionTemplateFieldsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
