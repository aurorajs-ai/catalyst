/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-tax-breakdown.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const purchaseInvoiceTaxBreakdown = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(purchaseInvoiceTaxBreakdown.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
