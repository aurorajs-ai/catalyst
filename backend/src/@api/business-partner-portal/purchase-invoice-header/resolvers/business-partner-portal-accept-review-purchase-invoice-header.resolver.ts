/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput and the mutation returns
 *    the invoice.
 *  - @Auth is the own `acceptReview` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual IN_REVIEW -> EXTRACTED transition against the roles of this account.
 */
import {
  BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.acceptReview')
export class BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler,
  ) {}

  @Mutation('businessPartnerPortalAcceptReviewPurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput,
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
