/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.update')
export class BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
