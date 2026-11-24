/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldByIdService } from '@app/business-partner-portal/extraction-template-field/application/find/business-partner-portal-find-extraction-template-field-by-id.service.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldByIdService } from '@app/business-partner-portal/extraction-template-field/application/update/business-partner-portal-update-extraction-template-field-by-id.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateExtractionTemplateFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindExtractionTemplateFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionTemplateField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalExtractionTemplateFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    const extractionTemplateField = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!extractionTemplateField) {
      throw new NotFoundException(
        `BusinessPartnerPortalExtractionTemplateField with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, extractionTemplateField);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
