/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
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
    const isAutomatic = options?.isAutomatic ?? false;
    const { invoice, state } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: payload.toStateId,
      isAutomatic,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
    });

    // A reviewer sending the invoice back to EXTRACTED asks for the programmatic steps again; an
    // automatic move is the caller's own step and that caller runs identification explicitly.
    if (
      isAutomatic ||
      state.code !== BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.EXTRACTED
    ) {
      return invoice;
    }

    await this.identificationService.main(
      payload.id,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
    );

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
