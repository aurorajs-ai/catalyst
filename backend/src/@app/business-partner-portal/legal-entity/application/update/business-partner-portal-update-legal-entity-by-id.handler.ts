/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '../custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateLegalEntityByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalLegalEntityCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntity.updated')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    const { customFieldValues, ...basePayload } = payload;
    const legalEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntity with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    // basePayload (customFieldValues already stripped): the relation is never a column the
    // parent's own diff/update path should see.
    const dataToUpdate = Obj.diffAtomic(basePayload, legalEntity);
    await this.db.transaction!(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        constraint,
        txHandlerMeta,
      );
      await this.customFieldValueService.save(payload.id, customFieldValues, 'update', {
        transaction: tx,
      });
    });

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
