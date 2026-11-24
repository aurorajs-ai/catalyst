/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTrace } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/find/business-partner-portal-find-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoiceTraceHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPurchaseInvoiceTraceService) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace> {
    const purchaseInvoiceTrace = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceTrace) {
      throw new NotFoundException(`BusinessPartnerPortalPurchaseInvoiceTrace not found`);
    }

    return purchaseInvoiceTrace;
  }
}
