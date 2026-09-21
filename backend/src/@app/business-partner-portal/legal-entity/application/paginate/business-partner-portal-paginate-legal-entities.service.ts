/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityRepository } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateLegalEntitiesService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleLegalEntityRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalLegalEntity>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
