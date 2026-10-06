/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (`toStateId` is no field of
  // the aggregate) and `stateId` is readOnly, which the pipeline would reject.
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.transitioned')
  async main(
    payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
    // Only in-process callers (a consumer job, the e2e) can request an automatic transition, which
    // skips the role check: the mode is a trailing argument, never read from `payload`, and the
    // resolver and the controller never pass it, so an API caller always runs a manual,
    // role-checked transition whatever its body carries.
    options?: { isAutomatic?: boolean },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const { invoice } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: payload.toStateId,
      isAutomatic: options?.isAutomatic ?? false,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
    });

    return invoice;
  }
}
