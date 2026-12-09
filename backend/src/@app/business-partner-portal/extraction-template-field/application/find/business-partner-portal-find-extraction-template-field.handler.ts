/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldService } from '@app/business-partner-portal/extraction-template-field/application/find/business-partner-portal-find-extraction-template-field.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindExtractionTemplateFieldHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindExtractionTemplateFieldService,
  ) {}

  @Format(BusinessPartnerPortalExtractionTemplateFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    const extractionTemplateField = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!extractionTemplateField) {
      throw new NotFoundException(`BusinessPartnerPortalExtractionTemplateField not found`);
    }

    return extractionTemplateField;
  }
}
