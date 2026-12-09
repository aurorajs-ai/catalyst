/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.get')
export class BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Query('businessPartnerPortalFindPurchaseInvoiceTaxBreakdownById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
