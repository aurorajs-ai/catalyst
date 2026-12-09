/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput and the mutation returns
 *    the invoice.
 *  - @Auth is the own `releaseHold` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual BLOCKED -> APPROVED transition against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.releaseHold')
export class BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler,
  ) {}

  @Mutation('businessPartnerPortalReleaseHoldPurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput,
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
