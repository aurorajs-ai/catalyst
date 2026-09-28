/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/paginate/business-partner-portal-paginate-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateTaxesFiscalPositionsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateTaxesFiscalPositionsService,
  ) {}

  @Format(BusinessPartnerPortalTaxFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
