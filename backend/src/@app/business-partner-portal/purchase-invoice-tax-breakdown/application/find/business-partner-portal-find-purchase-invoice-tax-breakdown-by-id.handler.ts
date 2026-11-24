/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/find/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    const purchaseInvoiceTaxBreakdown = await this.findByIdService.main(
      id,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceTaxBreakdown) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceTaxBreakdown with id: ${id}, not found`,
      );
    }

    return purchaseInvoiceTaxBreakdown;
  }
}
