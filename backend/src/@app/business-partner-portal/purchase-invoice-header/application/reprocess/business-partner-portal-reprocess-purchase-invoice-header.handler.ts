/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the payload is only the invoice id and the operation
 * returns the invoice.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.js';
import { businessPartnerPortalReprocessChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';

const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/**
 * Reprocesses an invoice with ONE operation, so the user never needs to know the flow:
 *
 * - `IN_REVIEW` holding `EXTENDING_FAILED`: repeats step 2 (manual move to `EXTENDING`).
 * - `IN_REVIEW` otherwise, or `ERROR`: identifies again, decides step 2 again with the supplier now
 *   stored and moves to `EXTENDING` or `EXTRACTED` (the shared routine, a manual move of the current
 *   account from the state the invoice is in). The edge `ERROR` -> `EXTENDING` is reachable only
 *   through here: the generic transition refuses `EXTENDING` without `EXTENDING_FAILED`.
 * - any other state: 409 before writing.
 *
 * Every manual move clears what a reprocess clears. Every move checks the roles of its edge with the
 * current account, so the permission of this operation and the role of the edge are two keys. It
 * runs no check of `PROCESSING` itself.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 */
@Injectable()
export class BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly transitionHandler: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
    private readonly routingService: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
  ) {}

  // Not decorated with @ApplySchema: the payload is only the id of the invoice to reprocess.
  async main(
    payload: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const invoice = await this.findByIdService.main(payload.id, {}, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    const [inReview, error, extending] = await Promise.all(
      [STATE.IN_REVIEW, STATE.ERROR, STATE.EXTENDING].map((code) =>
        this.stateReader.findStateByCode(
          ENTITY_TYPE,
          BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
          code,
        ),
      ),
    );

    const isInReview = invoice.stateId === inReview?.id;

    if (!isInReview && invoice.stateId !== error?.id) {
      throw this.notReprocessable(payload.id);
    }

    if (isInReview && invoice.issues.includes(ISSUE.EXTENDING_FAILED)) {
      if (!extending) {
        throw new Error(
          `State "${STATE.EXTENDING}" is not configured for purchase invoices: invoice ${payload.id} cannot be reprocessed`,
        );
      }

      // Manual mode with the current account, so the transition roles are checked; the mode is never
      // an argument of this operation.
      return await this.transitionHandler.main(
        { id: payload.id, toStateId: extending.id },
        handlerMeta,
      );
    }

    const routed = await this.routingService.main({
      invoiceId: payload.id,
      fromStateCode: isInReview ? STATE.IN_REVIEW : STATE.ERROR,
      origin: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
      account: handlerMeta?.currentAccount ?? null,
      changes: businessPartnerPortalReprocessChanges(),
    });

    // The move was refused (the row left its state between the read and the locked move): the
    // invoice keeps its state and issues. The identification the routine ran first may have updated
    // the supplier, the legal entity and their copied data.
    if (!routed) throw this.notReprocessable(payload.id);

    return routed.invoice;
  }

  private notReprocessable(invoiceId: string): ConflictException {
    // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
    return new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${invoiceId} is not in ${STATE.IN_REVIEW} nor ${STATE.ERROR} and cannot be reprocessed`,
      translation: 'business-partner-portal.error.purchaseInvoiceNotReprocessable',
    });
  }
}
