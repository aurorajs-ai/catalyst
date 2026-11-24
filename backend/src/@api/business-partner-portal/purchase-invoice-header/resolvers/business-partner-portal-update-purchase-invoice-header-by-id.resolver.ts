/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
// #region customizations
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
// #endregion
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePurchaseInvoiceHeaderById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
    // #region customizations
    // The user of a manual supplier or legal entity assignment, recorded in its copy trace line.
    @CurrentAccount() currentAccount?: AuthenticatedAccount,
    // #endregion
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    return await this.handler.main(payload, constraint, {
      // #region customizations
      currentAccount,
      // #endregion
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
