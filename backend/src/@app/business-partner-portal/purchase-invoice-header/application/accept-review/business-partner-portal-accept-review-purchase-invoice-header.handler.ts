/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalReprocessChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE_FIELD = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD;

/**
 * A reviewer accepts the review of an invoice whose document is doubtful: it moves from `IN_REVIEW`
 * to `EXTRACTED` with the changes of every manual entry (which remove `DOUBTFUL_DOCUMENT`) and stamps
 * `doubtAcceptedAt`, in the same move, recording that a person resolved the doubt. It runs no check
 * itself; the next `PROCESSING` runs all of them.
 *
 * Only an invoice in `IN_REVIEW` that holds `DOUBTFUL_DOCUMENT`, does not hold `EXTRACTION_FAILED`
 * and has a supplier assigned can be accepted; anything else is a 409.
 *
 * Two keys protect it: the `acceptReview` permission on the endpoint and the roles the state
 * machine checks on the manual `IN_REVIEW -> EXTRACTED` transition.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 */
@Injectable()
export class BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMoverService: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped.
  async main(
    payload: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const invoice = await this.findByIdService.main(payload.id, {}, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    const [inReview, extracted] = await Promise.all([
      this.stateReader.findStateByCode(ENTITY_TYPE, STATE_FIELD, STATE.IN_REVIEW),
      this.stateReader.findStateByCode(ENTITY_TYPE, STATE_FIELD, STATE.EXTRACTED),
    ]);

    if (!inReview || !extracted) {
      throw new Error(
        `States "${STATE.IN_REVIEW}" and "${STATE.EXTRACTED}" must be configured for purchase invoices: invoice ${payload.id} cannot be accepted`,
      );
    }

    // The IN_REVIEW -> EXTRACTED edge exists for any review reason, and the manual ERROR ->
    // EXTRACTED edge would let an invoice in ERROR through: the screen offers the action only here.
    const isAcceptable =
      invoice.stateId === inReview.id &&
      invoice.issues.includes(ISSUE.DOUBTFUL_DOCUMENT) &&
      !invoice.issues.includes(ISSUE.EXTRACTION_FAILED) &&
      invoice.businessPartnerId != null;

    if (!isAcceptable) {
      // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id} is not in ${STATE.IN_REVIEW} with ${ISSUE.DOUBTFUL_DOCUMENT}, without ${ISSUE.EXTRACTION_FAILED} and with a supplier: its review cannot be accepted`,
        translation: 'business-partner-portal.error.purchaseInvoiceReviewNotAcceptable',
      });
    }

    // Manual mode with the current account, so the transition roles are checked; never read from
    // the payload.
    const reprocess = businessPartnerPortalReprocessChanges();
    const { invoice: movedInvoice } = await this.stateMoverService.main({
      invoiceId: payload.id,
      toStateId: extracted.id,
      isAutomatic: false,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
      // The doubt closes with the acceptance, in the same move: afterwards no return to the flow asks
      // for the reconciliation nor sends the invoice back to review for doubt.
      invoiceChanges: { ...reprocess.invoiceChanges, doubtAcceptedAt: new Date().toISOString() },
      issueChanges: reprocess.issueChanges,
    });

    return movedInvoice;
  }
}
