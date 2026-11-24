/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityService } from '@app/business-partner-portal/business-partner-legal-entity/application/create/business-partner-portal-create-business-partner-legal-entity.service.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/find/business-partner-portal-find-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnerLegalEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateBusinessPartnerLegalEntityService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.created')
  @ApplySchema({
    schema: BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.businessPartnerId,
      payload.legalEntityId,
      {},
      handlerMeta,
    );
  }
}
