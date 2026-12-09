/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalPartnerAddress } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePartnerAddressByIdService } from '@app/business-partner-portal/partner-address/application/delete/business-partner-portal-delete-partner-address-by-id.service.js';
import { BusinessPartnerPortalFindPartnerAddressByIdService } from '@app/business-partner-portal/partner-address/application/find/business-partner-portal-find-partner-address-by-id.service.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePartnerAddressByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePartnerAddressByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerAddressByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerAddress.deleted')
  @Format(BusinessPartnerPortalPartnerAddressFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    const partnerAddress = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerAddress) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerAddress with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return partnerAddress;
  }
}
