/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalSavePurchaseInvoiceHeaderResolver {
  constructor(private readonly handler: BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler) {}

  @Mutation('businessPartnerPortalSavePurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
