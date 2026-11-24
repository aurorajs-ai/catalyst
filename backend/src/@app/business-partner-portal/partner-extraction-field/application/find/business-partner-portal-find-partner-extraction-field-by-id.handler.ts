/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/find/business-partner-portal-find-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerExtractionFieldByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPartnerExtractionFieldByIdService,
  ) {}

  @Format(BusinessPartnerPortalPartnerExtractionFieldFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    const partnerExtractionField = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerExtractionField) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerExtractionField with id: ${id}, not found`,
      );
    }

    return partnerExtractionField;
  }
}
