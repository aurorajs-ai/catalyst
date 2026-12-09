/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner.service.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindBusinessPartnerService) {}

  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    const businessPartner = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!businessPartner) {
      throw new NotFoundException(`BusinessPartnerPortalBusinessPartner not found`);
    }

    return businessPartner;
  }
}
