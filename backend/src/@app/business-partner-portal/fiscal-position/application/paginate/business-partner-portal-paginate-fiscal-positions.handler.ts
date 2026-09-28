/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/paginate/business-partner-portal-paginate-fiscal-positions.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateFiscalPositionsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateFiscalPositionsService,
  ) {}

  @Format(BusinessPartnerPortalFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
