/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/find/business-partner-portal-find-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldByIdService } from '@app/business-partner-portal/partner-extraction-field/application/update/business-partner-portal-update-partner-extraction-field-by-id.service.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerExtractionFieldByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerExtractionFieldByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerExtractionField.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    const partnerExtractionField = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!partnerExtractionField) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerExtractionField with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, partnerExtractionField);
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
