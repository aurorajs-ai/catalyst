/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeader } from '@api/graphql';
import { BusinessPartnerPortalGetSalesInvoiceHeadersHandler } from '@app/business-partner-portal/sales-invoice-header';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.salesInvoiceHeader.get')
export class BusinessPartnerPortalGetSalesInvoiceHeadersResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetSalesInvoiceHeadersHandler) {}

  @Query('businessPartnerPortalGetSalesInvoiceHeaders')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
