/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/find/business-partner-portal-find-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/update/business-partner-portal-update-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    const businessPartnerLegalEntity = await this.findByIdService.main(
      payload.businessPartnerId,
      payload.legalEntityId,
      constraint,
      handlerMeta,
    );

    if (!businessPartnerLegalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalBusinessPartnerLegalEntity with businessPartnerId: ${payload.businessPartnerId}, legalEntityId: ${payload.legalEntityId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, businessPartnerLegalEntity);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        businessPartnerId: payload.businessPartnerId,
        legalEntityId: payload.legalEntityId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.businessPartnerId,
      payload.legalEntityId,
      constraint,
      handlerMeta,
    );
  }
}
