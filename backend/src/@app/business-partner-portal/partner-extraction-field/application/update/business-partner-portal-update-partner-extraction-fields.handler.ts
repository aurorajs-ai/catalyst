/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsService } from '@app/business-partner-portal/partner-extraction-field/application/get/business-partner-portal-get-partner-extraction-fields.service.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldsService } from '@app/business-partner-portal/partner-extraction-field/application/update/business-partner-portal-update-partner-extraction-fields.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdatePartnerExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetPartnerExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerExtractionField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
