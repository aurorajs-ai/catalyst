/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql';
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersHandler } from '@app/business-partner-portal/purchase-invoice-header';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.get')
export class BusinessPartnerPortalGetPurchaseInvoiceHeadersResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPurchaseInvoiceHeadersHandler) {}

  @Query('businessPartnerPortalGetPurchaseInvoiceHeaders')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
