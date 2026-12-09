/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalSavePurchaseInvoiceHeaderInput (the whole edited invoice) and
 *    the mutation returns the saved invoice, not a boolean.
 *  - the scaffold's `constraint` argument is gone: the save reads one invoice by id.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the reviewer is the user of the
 *    manual master-data copy recorded in its trace line and of the rules evaluation.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalSavePurchaseInvoiceHeaderResolver {
  constructor(private readonly handler: BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler) {}

  @Mutation('businessPartnerPortalSavePurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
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
