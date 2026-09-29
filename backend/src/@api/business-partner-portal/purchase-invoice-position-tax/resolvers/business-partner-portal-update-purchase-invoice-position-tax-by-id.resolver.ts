/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoicePositionTax,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.update')
export class BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePurchaseInvoicePositionTaxById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
