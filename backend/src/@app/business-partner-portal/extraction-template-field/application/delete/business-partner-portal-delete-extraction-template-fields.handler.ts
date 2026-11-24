/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/delete/business-partner-portal-delete-extraction-template-fields.service.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/get/business-partner-portal-get-extraction-template-fields.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionTemplateFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteExtractionTemplateFieldsService,
    private readonly getService: BusinessPartnerPortalGetExtractionTemplateFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionTemplateField.deleted')
  @Format(BusinessPartnerPortalExtractionTemplateFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField[]> {
    const extractionTemplateFields = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return extractionTemplateFields;
  }
}
