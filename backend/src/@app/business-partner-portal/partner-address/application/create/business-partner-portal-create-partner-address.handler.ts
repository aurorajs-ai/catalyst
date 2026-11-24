/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerAddressInput,
  BusinessPartnerPortalPartnerAddress,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerAddressService } from '@app/business-partner-portal/partner-address/application/create/business-partner-portal-create-partner-address.service.js';
import { BusinessPartnerPortalFindPartnerAddressByIdService } from '@app/business-partner-portal/partner-address/application/find/business-partner-portal-find-partner-address-by-id.service.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePartnerAddressHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePartnerAddressService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerAddressByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerAddress.created')
  @ApplySchema({ schema: BusinessPartnerPortalPartnerAddressFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreatePartnerAddressInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
