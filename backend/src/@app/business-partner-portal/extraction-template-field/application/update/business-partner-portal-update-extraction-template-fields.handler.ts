/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/get/business-partner-portal-get-extraction-template-fields.service.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/update/business-partner-portal-update-extraction-template-fields.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateExtractionTemplateFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateExtractionTemplateFieldsService,
    private readonly getService: BusinessPartnerPortalGetExtractionTemplateFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionTemplateField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalExtractionTemplateFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
