/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/paginate/business-partner-portal-paginate-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePurchaseInvoicePositionsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePurchaseInvoicePositionsService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoicePositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
