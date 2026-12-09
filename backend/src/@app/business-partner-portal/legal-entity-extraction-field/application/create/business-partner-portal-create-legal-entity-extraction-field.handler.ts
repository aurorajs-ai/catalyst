/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
  BusinessPartnerPortalLegalEntityExtractionField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldService } from '@app/business-partner-portal/legal-entity-extraction-field/application/create/business-partner-portal-create-legal-entity-extraction-field.service.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/find/business-partner-portal-find-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityExtractionFieldHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateLegalEntityExtractionFieldService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.created')
  @ApplySchema({
    schema: BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
