/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * A person releases a held invoice before its hold days pass: it moves to `APPROVED` and the
 * `HOLD_RELEASED` notice goes out. The delayed job that was scheduled for the hold finds the invoice
 * no longer held and does nothing.
 *
 * Two keys protect it: the `releaseHold` permission on the endpoint and the roles the state machine
 * checks on the manual `BLOCKED -> APPROVED` transition.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-092
 */
@Injectable()
export class BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly releaser: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
  ) {}

  // Not decorated with @ApplySchema: the payload is only the id of the invoice to release.
  async main(
    payload: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    // Manual mode with the current account, so the transition roles are checked; never read from
    // the payload.
    const { invoice } = await this.releaser.main({
      invoiceId: payload.id,
      isAutomatic: false,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
    });

    return invoice!;
  }
}
