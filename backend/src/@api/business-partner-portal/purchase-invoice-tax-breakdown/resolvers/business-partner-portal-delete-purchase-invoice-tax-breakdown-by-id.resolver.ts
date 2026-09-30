/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.delete')
export class BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalDeletePurchaseInvoiceTaxBreakdownById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
