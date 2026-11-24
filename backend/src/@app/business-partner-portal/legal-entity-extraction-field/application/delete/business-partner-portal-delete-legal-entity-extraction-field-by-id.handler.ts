/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/delete/business-partner-portal-delete-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/find/business-partner-portal-find-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return legalEntityExtractionField;
  }
}
