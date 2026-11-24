/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteExtractionTemplateFieldByIdService } from '@app/business-partner-portal/extraction-template-field/application/delete/business-partner-portal-delete-extraction-template-field-by-id.service.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldByIdService } from '@app/business-partner-portal/extraction-template-field/application/find/business-partner-portal-find-extraction-template-field-by-id.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionTemplateFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteExtractionTemplateFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindExtractionTemplateFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionTemplateField.deleted')
  @Format(BusinessPartnerPortalExtractionTemplateFieldFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    const extractionTemplateField = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!extractionTemplateField) {
      throw new NotFoundException(
        `BusinessPartnerPortalExtractionTemplateField with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return extractionTemplateField;
  }
}
