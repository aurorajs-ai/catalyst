/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-tax-breakdown.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
