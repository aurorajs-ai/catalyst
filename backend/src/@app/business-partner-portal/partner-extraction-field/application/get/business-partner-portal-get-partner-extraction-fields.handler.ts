/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsService } from '@app/business-partner-portal/partner-extraction-field/application/get/business-partner-portal-get-partner-extraction-fields.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPartnerExtractionFieldsHandler {
  constructor(
    private readonly getService: BusinessPartnerPortalGetPartnerExtractionFieldsService,
  ) {}

  @Format(BusinessPartnerPortalPartnerExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
