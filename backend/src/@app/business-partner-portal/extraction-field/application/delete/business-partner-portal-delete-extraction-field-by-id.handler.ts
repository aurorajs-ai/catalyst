/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/extraction-field.aurora.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteExtractionFieldByIdService } from '@app/business-partner-portal/extraction-field/application/delete/business-partner-portal-delete-extraction-field-by-id.service.js';
import { BusinessPartnerPortalFindExtractionFieldByIdService } from '@app/business-partner-portal/extraction-field/application/find/business-partner-portal-find-extraction-field-by-id.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionField.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return extractionField;
  }
}
