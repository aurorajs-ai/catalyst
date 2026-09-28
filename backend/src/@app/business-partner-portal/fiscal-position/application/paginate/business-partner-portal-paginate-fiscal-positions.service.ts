/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleFiscalPositionRepository } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateFiscalPositionsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleFiscalPositionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalFiscalPosition>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
