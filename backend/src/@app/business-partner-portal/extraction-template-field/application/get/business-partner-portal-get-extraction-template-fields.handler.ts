/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/get/business-partner-portal-get-extraction-template-fields.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetExtractionTemplateFieldsHandler {
  constructor(
    private readonly getService: BusinessPartnerPortalGetExtractionTemplateFieldsService,
  ) {}

  @Format(BusinessPartnerPortalExtractionTemplateFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
