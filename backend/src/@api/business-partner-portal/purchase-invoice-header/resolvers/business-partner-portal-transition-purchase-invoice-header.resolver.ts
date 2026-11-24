/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput and the mutation returns
 *    the invoice.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
  ) {}

  @Mutation('businessPartnerPortalTransitionPurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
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
