/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePartnerExtractionFieldsService } from '@app/business-partner-portal/partner-extraction-field/application/delete/business-partner-portal-delete-partner-extraction-fields.service.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsService } from '@app/business-partner-portal/partner-extraction-field/application/get/business-partner-portal-get-partner-extraction-fields.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePartnerExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeletePartnerExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetPartnerExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerExtractionField.deleted')
  @Format(BusinessPartnerPortalPartnerExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField[]> {
    const partnerExtractionFields = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return partnerExtractionFields;
  }
}
