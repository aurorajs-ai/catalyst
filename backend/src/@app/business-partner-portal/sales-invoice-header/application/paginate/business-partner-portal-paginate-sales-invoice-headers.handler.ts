/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSalesInvoiceHeadersService } from '@app/business-partner-portal/sales-invoice-header/application/paginate/business-partner-portal-paginate-sales-invoice-headers.service.js';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateSalesInvoiceHeadersHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateSalesInvoiceHeadersService,
  ) {}

  @Format(BusinessPartnerPortalSalesInvoiceHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
