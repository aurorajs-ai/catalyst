/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-tax.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
