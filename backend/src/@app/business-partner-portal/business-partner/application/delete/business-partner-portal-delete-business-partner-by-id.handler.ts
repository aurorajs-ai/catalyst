/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql';
import {
  BusinessPartnerPortalDeleteBusinessPartnerByIdService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteBusinessPartnerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteBusinessPartnerByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartner.deleted')
  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    const businessPartner = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!businessPartner) {
      throw new NotFoundException(`BusinessPartnerPortalBusinessPartner with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return businessPartner;
  }
}
