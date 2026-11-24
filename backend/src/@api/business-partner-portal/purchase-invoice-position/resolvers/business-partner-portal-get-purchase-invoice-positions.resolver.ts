/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsHandler } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
