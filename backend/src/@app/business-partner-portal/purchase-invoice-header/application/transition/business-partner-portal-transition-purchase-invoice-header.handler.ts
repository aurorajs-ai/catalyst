/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (`toStateId` is no field of
  // the aggregate) and `stateId` is readOnly, which the pipeline would reject.
  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-013
   */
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

    // Leaving DUPLICATE manually is only allowed through force-duplicate, which also sets
    // `isDuplicateForced`; the same manual edge here would re-run the duplicate check and send the
    // invoice straight back, with a second notice. Automatic moves have no edge out of DUPLICATE.
    if (!isAutomatic) {
      const invoice = await this.findByIdService.main(payload.id, {}, handlerMeta);
      const duplicate = await this.stateReader.findStateByCode(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.DUPLICATE,
      );

      // A missing invoice is left to the mover, which raises the not found.
      if (invoice && invoice.stateId === duplicate?.id) {
        // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} is in the ${BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.DUPLICATE} state and can only leave it through the force-duplicate operation`,
          translation: 'business-partner-portal.error.purchaseInvoiceDuplicateNeedsForce',
        });
      }

      // Leaving HELD manually is only allowed through release-hold: it has its own permission and
      // sends the HOLD_RELEASED notice, which this generic move would skip.
      const held = await this.stateReader.findStateByCode(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.HELD,
      );

      if (invoice && invoice.stateId === held?.id) {
        throw new ConflictException({
          statusCode: 409,
          error: 'Conflict',
          message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} is in the ${BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.HELD} state and can only leave it through the release-hold operation`,
          translation: 'business-partner-portal.error.purchaseInvoiceHeldNeedsRelease',
        });
      }
    }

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

    const { isDeleted } = await this.identificationService.main(
      payload.id,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
      handlerMeta?.currentAccount,
    );

    // A rule deleted the invoice: there is nothing to re-read, the moved invoice is what remains.
    if (isDeleted) return invoice;

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
