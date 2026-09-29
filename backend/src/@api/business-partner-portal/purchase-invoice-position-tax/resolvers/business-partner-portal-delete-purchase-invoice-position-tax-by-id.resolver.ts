/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.delete')
export class BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalDeletePurchaseInvoicePositionTaxById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
