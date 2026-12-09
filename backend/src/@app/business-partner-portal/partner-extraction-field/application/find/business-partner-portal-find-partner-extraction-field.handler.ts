/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldService } from '@app/business-partner-portal/partner-extraction-field/application/find/business-partner-portal-find-partner-extraction-field.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerExtractionFieldHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPartnerExtractionFieldService,
  ) {}

  @Format(BusinessPartnerPortalPartnerExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    const partnerExtractionField = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!partnerExtractionField) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerExtractionField not found`);
    }

    return partnerExtractionField;
  }
}
