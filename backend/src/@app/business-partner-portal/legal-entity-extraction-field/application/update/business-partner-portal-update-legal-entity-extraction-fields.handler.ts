/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/get/business-partner-portal-get-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/update/business-partner-portal-update-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetLegalEntityExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
