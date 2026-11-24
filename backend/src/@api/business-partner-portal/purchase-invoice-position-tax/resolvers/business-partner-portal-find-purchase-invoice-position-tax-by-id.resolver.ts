/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.get')
export class BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Query('businessPartnerPortalFindPurchaseInvoicePositionTaxById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
