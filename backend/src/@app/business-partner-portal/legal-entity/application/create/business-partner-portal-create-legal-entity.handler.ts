/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityService } from '@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateLegalEntityService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntity.created')
  @ApplySchema({ schema: BusinessPartnerPortalLegalEntityFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateLegalEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
