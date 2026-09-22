/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/paginate/business-partner-portal-paginate-legal-entities.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateLegalEntitiesHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateLegalEntitiesService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
