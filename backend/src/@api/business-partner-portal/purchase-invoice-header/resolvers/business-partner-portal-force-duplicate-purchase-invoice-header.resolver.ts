/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput and the mutation returns
 *    the invoice.
 *  - @Auth is the own `forceDuplicate` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual DUPLICATE -> EXTRACTED transition against the roles of this account.
 */
import {
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate')
export class BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler,
  ) {}

  @Mutation('businessPartnerPortalForceDuplicatePurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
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
