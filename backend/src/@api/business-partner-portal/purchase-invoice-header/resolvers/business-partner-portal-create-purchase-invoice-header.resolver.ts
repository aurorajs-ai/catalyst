/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount, so the state machine entry
 *    records who created the invoice header.
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.create')
export class BusinessPartnerPortalCreatePurchaseInvoiceHeaderResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler) {}

  @Mutation('businessPartnerPortalCreatePurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
