/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldService } from '@app/business-partner-portal/legal-entity-extraction-field/application/find/business-partner-portal-find-legal-entity-extraction-field.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityExtractionFieldHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindLegalEntityExtractionFieldService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    const legalEntityExtractionField = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!legalEntityExtractionField) {
      throw new NotFoundException(`BusinessPartnerPortalLegalEntityExtractionField not found`);
    }

    return legalEntityExtractionField;
  }
}
