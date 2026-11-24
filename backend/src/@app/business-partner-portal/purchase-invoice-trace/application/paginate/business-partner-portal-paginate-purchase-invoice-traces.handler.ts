/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/paginate/business-partner-portal-paginate-purchase-invoice-traces.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePurchaseInvoiceTracesHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePurchaseInvoiceTracesService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
