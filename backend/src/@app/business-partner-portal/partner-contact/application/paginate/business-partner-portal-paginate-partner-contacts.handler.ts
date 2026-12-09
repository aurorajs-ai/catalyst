/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { IamAccount, Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/paginate/business-partner-portal-paginate-partner-contacts.service.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePartnerContactsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePartnerContactsService,
  ) {}

  @Format(BusinessPartnerPortalPartnerContactFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
