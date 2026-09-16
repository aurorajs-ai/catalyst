/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner, IamAccount } from '@api/graphql';
import { BusinessPartnerPortalFindBusinessPartnerService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner.service';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindBusinessPartnerService) {}

  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    account: IamAccount,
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
