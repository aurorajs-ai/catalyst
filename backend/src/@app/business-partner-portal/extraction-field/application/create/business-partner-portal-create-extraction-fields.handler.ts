/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalCreateExtractionFieldInput } from '@api/graphql.js';
import { BusinessPartnerPortalCreateExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/create/business-partner-portal-create-extraction-fields.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionField.created', { returnInputPayload: true })
  @ApplySchema({ schema: BusinessPartnerPortalExtractionFieldFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateExtractionFieldInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
