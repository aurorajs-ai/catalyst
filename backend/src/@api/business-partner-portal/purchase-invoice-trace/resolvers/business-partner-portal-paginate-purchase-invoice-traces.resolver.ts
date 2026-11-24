/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTracesHandler } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTrace.get')
export class BusinessPartnerPortalPaginatePurchaseInvoiceTracesResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginatePurchaseInvoiceTracesHandler,
  ) {}

  @Query('businessPartnerPortalPaginatePurchaseInvoiceTraces')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
