/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository } from '@app/business-partner-portal/extraction-template-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-template-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindExtractionTemplateFieldService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    const extractionTemplateField = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return extractionTemplateField;
  }
}
