/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleExtractionFieldRepository } from '@app/business-partner-portal/extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-field.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateExtractionFieldsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleExtractionFieldRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalExtractionField>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
