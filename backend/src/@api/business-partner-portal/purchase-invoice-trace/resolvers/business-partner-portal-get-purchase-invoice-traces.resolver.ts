/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTrace } from '@api/graphql.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesHandler } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTrace.get')
export class BusinessPartnerPortalGetPurchaseInvoiceTracesResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPurchaseInvoiceTracesHandler) {}

  @Query('businessPartnerPortalGetPurchaseInvoiceTraces')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
