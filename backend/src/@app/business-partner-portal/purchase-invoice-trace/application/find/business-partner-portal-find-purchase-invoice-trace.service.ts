/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTrace } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository } from '@app/business-partner-portal/purchase-invoice-trace/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-trace.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoiceTraceService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace> {
    const purchaseInvoiceTrace = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return purchaseInvoiceTrace;
  }
}
