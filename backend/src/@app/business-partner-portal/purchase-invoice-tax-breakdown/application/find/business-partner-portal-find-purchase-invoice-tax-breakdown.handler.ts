/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/find/business-partner-portal-find-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    const purchaseInvoiceTaxBreakdown = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceTaxBreakdown) {
      throw new NotFoundException(`BusinessPartnerPortalPurchaseInvoiceTaxBreakdown not found`);
    }

    return purchaseInvoiceTaxBreakdown;
  }
}
