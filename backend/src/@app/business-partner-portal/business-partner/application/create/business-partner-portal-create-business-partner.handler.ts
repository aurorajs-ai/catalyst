/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalCreateBusinessPartnerService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnerHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateBusinessPartnerService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.created')
  @ApplySchema(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
