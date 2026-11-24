/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerExtractionFieldInput,
  BusinessPartnerPortalPartnerExtractionField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerExtractionFieldService } from '@app/business-partner-portal/partner-extraction-field/application/create/business-partner-portal-create-partner-extraction-field.service.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/find/business-partner-portal-find-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePartnerExtractionFieldHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePartnerExtractionFieldService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerExtractionField.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePartnerExtractionFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
