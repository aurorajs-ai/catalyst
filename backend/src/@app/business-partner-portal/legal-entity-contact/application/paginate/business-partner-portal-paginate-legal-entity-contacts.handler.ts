/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateLegalEntityContactsService } from '@app/business-partner-portal/legal-entity-contact/application/paginate/business-partner-portal-paginate-legal-entity-contacts.service.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateLegalEntityContactsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateLegalEntityContactsService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityContactFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
