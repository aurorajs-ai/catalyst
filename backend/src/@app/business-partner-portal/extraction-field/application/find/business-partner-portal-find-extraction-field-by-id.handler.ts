/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionFieldByIdService } from '@app/business-partner-portal/extraction-field/application/find/business-partner-portal-find-extraction-field-by-id.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindExtractionFieldByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindExtractionFieldByIdService,
  ) {}

  @Format(BusinessPartnerPortalExtractionFieldFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionField> {
    const extractionField = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!extractionField) {
      throw new NotFoundException(`BusinessPartnerPortalExtractionField with id: ${id}, not found`);
    }

    return extractionField;
  }
}
