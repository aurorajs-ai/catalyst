/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/paginate/business-partner-portal-paginate-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateBusinessPartnersLegalEntitiesService,
  ) {}

  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
