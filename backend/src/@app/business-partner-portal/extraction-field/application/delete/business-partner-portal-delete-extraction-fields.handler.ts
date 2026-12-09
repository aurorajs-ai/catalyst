/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/delete/business-partner-portal-delete-extraction-fields.service.js';
import { BusinessPartnerPortalGetExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/get/business-partner-portal-get-extraction-fields.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionField.deleted')
  @Format(BusinessPartnerPortalExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionField[]> {
    const extractionFields = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return extractionFields;
  }
}
