/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/find/business-partner-portal-find-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityExtractionFieldByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    const legalEntityExtractionField = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!legalEntityExtractionField) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntityExtractionField with id: ${id}, not found`,
      );
    }

    return legalEntityExtractionField;
  }
}
