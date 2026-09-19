/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSalesInvoicePositionsService } from '@app/business-partner-portal/sales-invoice-position/application/paginate/business-partner-portal-paginate-sales-invoice-positions.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateSalesInvoicePositionsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateSalesInvoicePositionsService,
  ) {}

  @Format(BusinessPartnerPortalSalesInvoicePositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
