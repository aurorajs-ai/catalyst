/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput } from '@api/graphql.js';
import { BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/create/business-partner-portal-create-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.created', {
    returnInputPayload: true,
  })
  @ApplySchema({
    schema: BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
