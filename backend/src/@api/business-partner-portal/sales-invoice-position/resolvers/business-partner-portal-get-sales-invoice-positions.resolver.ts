/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePosition } from '@api/graphql';
import { BusinessPartnerPortalGetSalesInvoicePositionsHandler } from '@app/business-partner-portal/sales-invoice-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.salesInvoicePosition.get')
export class BusinessPartnerPortalGetSalesInvoicePositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetSalesInvoicePositionsHandler) {}

  @Query('businessPartnerPortalGetSalesInvoicePositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
