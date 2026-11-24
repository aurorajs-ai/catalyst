/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityService } from '@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '../custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateLegalEntityService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalLegalEntityCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntity.created')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateLegalEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    const { customFieldValues, ...basePayload } = payload;

    await this.db.transaction!(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.createService.main(basePayload, txHandlerMeta);
      await this.customFieldValueService.save(payload.id, customFieldValues, 'create', {
        transaction: tx,
      });
    });

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
