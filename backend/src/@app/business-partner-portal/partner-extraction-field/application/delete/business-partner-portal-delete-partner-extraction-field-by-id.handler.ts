/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/delete/business-partner-portal-delete-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/find/business-partner-portal-find-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePartnerExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePartnerExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerExtractionField.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return partnerExtractionField;
  }
}
