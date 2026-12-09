/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionFieldService } from '@app/business-partner-portal/extraction-field/application/find/business-partner-portal-find-extraction-field.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindExtractionFieldHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindExtractionFieldService) {}

  @Format(BusinessPartnerPortalExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionField> {
    const extractionField = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!extractionField) {
      throw new NotFoundException(`BusinessPartnerPortalExtractionField not found`);
    }

    return extractionField;
  }
}
