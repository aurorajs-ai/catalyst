/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetSalesInvoicePositionsService } from '@app/business-partner-portal/sales-invoice-position/application/get/business-partner-portal-get-sales-invoice-positions.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetSalesInvoicePositionsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetSalesInvoicePositionsService) {}

  @Format(BusinessPartnerPortalSalesInvoicePositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
