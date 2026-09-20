/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalGetSalesInvoiceHeadersService } from '@app/business-partner-portal/sales-invoice-header/application/get/business-partner-portal-get-sales-invoice-headers.service.js';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetSalesInvoiceHeadersHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetSalesInvoiceHeadersService) {}

  @Format(BusinessPartnerPortalSalesInvoiceHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
