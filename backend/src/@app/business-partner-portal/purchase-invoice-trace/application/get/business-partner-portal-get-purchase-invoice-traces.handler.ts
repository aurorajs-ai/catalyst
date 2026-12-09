/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTrace } from '@api/graphql.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/get/business-partner-portal-get-purchase-invoice-traces.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPurchaseInvoiceTracesHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPurchaseInvoiceTracesService) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
