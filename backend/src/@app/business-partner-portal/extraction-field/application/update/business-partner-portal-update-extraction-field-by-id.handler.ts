/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionField,
  BusinessPartnerPortalUpdateExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionFieldByIdService } from '@app/business-partner-portal/extraction-field/application/find/business-partner-portal-find-extraction-field-by-id.service.js';
import { BusinessPartnerPortalUpdateExtractionFieldByIdService } from '@app/business-partner-portal/extraction-field/application/update/business-partner-portal-update-extraction-field-by-id.service.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.extractionField.updated')
  @ApplySchema({ schema: BusinessPartnerPortalExtractionFieldFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateExtractionFieldByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionField> {
    const extractionField = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!extractionField) {
      throw new NotFoundException(
        `BusinessPartnerPortalExtractionField with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, extractionField);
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
