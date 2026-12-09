/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-tax-breakdown.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
