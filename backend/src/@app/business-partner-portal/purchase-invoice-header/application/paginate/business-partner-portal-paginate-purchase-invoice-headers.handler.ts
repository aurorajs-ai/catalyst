/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/paginate/business-partner-portal-paginate-purchase-invoice-headers.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePurchaseInvoiceHeadersHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePurchaseInvoiceHeadersService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
