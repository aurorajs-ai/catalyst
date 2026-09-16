/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { IamAccount, Pagination } from '@api/graphql';
import { BusinessPartnerPortalPaginateBusinessPartnersService } from '@app/business-partner-portal/business-partner/application/paginate/business-partner-portal-paginate-business-partners.service';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateBusinessPartnersHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateBusinessPartnersService,
  ) {}

  @Format(BusinessPartnerPortalBusinessPartnerFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
