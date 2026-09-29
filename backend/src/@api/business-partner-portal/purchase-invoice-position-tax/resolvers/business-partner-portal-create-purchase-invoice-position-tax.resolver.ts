/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalPurchaseInvoicePositionTax,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.create')
export class BusinessPartnerPortalCreatePurchaseInvoicePositionTaxResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxHandler,
  ) {}

  @Mutation('businessPartnerPortalCreatePurchaseInvoicePositionTax')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
