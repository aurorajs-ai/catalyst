/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.create')
export class BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownHandler,
  ) {}

  @Mutation('businessPartnerPortalCreatePurchaseInvoiceTaxBreakdown')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
