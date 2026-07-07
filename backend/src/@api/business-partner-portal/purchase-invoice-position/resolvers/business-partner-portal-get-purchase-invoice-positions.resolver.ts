/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePosition } from '@api/graphql';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsHandler } from '@app/business-partner-portal/purchase-invoice-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePosition.get')
export class BusinessPartnerPortalGetPurchaseInvoicePositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPurchaseInvoicePositionsHandler) {}

  @Query('businessPartnerPortalGetPurchaseInvoicePositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
