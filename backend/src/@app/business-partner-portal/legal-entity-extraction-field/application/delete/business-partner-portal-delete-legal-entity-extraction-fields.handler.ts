/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/delete/business-partner-portal-delete-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/get/business-partner-portal-get-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteLegalEntityExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetLegalEntityExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.deleted')
  @Format(BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField[]> {
    const legalEntityExtractionFields = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return legalEntityExtractionFields;
  }
}
