/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
