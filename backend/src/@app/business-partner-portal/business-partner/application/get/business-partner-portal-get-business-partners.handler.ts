/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner, IamAccount } from '@api/graphql';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/application/get/business-partner-portal-get-business-partners.service';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetBusinessPartnersHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetBusinessPartnersService) {}

  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
