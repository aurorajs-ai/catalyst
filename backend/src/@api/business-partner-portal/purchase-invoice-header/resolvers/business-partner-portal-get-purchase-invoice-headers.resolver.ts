/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
