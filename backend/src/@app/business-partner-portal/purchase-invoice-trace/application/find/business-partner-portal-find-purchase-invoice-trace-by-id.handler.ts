/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTrace } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTraceByIdService } from '@app/business-partner-portal/purchase-invoice-trace/application/find/business-partner-portal-find-purchase-invoice-trace-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoiceTraceByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTraceByIdService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace> {
    const purchaseInvoiceTrace = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!purchaseInvoiceTrace) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceTrace with id: ${id}, not found`,
      );
    }

    return purchaseInvoiceTrace;
  }
}
