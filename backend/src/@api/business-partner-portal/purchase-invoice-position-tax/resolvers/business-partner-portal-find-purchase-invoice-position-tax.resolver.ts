/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.get')
export class BusinessPartnerPortalFindPurchaseInvoicePositionTaxResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoicePositionTaxHandler,
  ) {}

  @Query('businessPartnerPortalFindPurchaseInvoicePositionTax')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
