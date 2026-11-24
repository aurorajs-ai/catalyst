/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateExtractionTemplateFieldInput,
  BusinessPartnerPortalExtractionTemplateField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateExtractionTemplateFieldService } from '@app/business-partner-portal/extraction-template-field/application/create/business-partner-portal-create-extraction-template-field.service.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldByIdService } from '@app/business-partner-portal/extraction-template-field/application/find/business-partner-portal-find-extraction-template-field-by-id.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateExtractionTemplateFieldHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateExtractionTemplateFieldService,
    private readonly findByIdService: BusinessPartnerPortalFindExtractionTemplateFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionTemplateField.created')
  @ApplySchema({
    schema: BusinessPartnerPortalExtractionTemplateFieldFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreateExtractionTemplateFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
