/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/find/business-partner-portal-find-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdService } from '@app/business-partner-portal/legal-entity-extraction-field/application/update/business-partner-portal-update-legal-entity-extraction-field-by-id.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    const legalEntityExtractionField = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!legalEntityExtractionField) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntityExtractionField with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, legalEntityExtractionField);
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
