/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
  ) {}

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

    return businessPartner;
  }
}
