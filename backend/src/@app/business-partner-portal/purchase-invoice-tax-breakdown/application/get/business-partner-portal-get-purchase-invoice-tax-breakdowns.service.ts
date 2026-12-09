/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-tax-breakdown.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
