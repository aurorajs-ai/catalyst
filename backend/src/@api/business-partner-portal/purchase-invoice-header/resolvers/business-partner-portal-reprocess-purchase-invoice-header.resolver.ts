/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput and the mutation returns
 *    the invoice.
 *  - @Auth is the own `reprocess` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition the operation picks against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 */
@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.reprocess')
export class BusinessPartnerPortalReprocessPurchaseInvoiceHeaderResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler,
  ) {}

  @Mutation('businessPartnerPortalReprocessPurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput,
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
