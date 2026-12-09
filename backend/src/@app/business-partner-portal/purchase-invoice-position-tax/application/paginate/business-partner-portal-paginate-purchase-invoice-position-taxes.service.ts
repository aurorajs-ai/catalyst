/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-tax.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalPurchaseInvoicePositionTax>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
