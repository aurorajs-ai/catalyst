// Leaf paths: the barrel re-exports no producer (and a producer reaches the mover, which reaches this service).
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import type { WrapperType } from '@aurorajs.dev/core-back';
import type { AutomationStateMachineStateSnapshot } from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

/** The invoice fields this service reads: what the notice shows plus who to notify. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice {
  id: string;
  invoiceNumber: string;
  legalEntityId?: string | null;
  supplierLegalName?: string | null;
  supplierTin?: string | null;
  invoiceDate?: string | null;
  totalAmount: number;
  currencyCode?: string | null;
}

// These review states carry their own notice (PRD F13), emitted by the flow that enters them.
const STATES_WITH_OWN_NOTICE: readonly string[] = [
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.BLOCKED_WITHOUT_SUPPLIER,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.DUPLICATE,
];

/**
 * What entering a state implies for the invoice. The single place that decides it, so every caller
 * that moves an invoice (the identification pause, the manual reprocess, the transition operation,
 * the rules engine `MOVE_TO_STATE`) reuses it. Entering `EXTENSION_IN_PROGRESS` enqueues the step 2
 * job; entering a state of category `READY_TO_SEND` (the category, not a state code: a client may
 * configure more than one) enqueues the send job; entering `SEND_ERROR` sends the send-error notice;
 * entering a review state sends the review notice. Call it AFTER the transaction that wrote
 * the state commits: a notice must not announce a move that rolled back, and a job must not see
 * the invoice before it moved.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-028
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-035
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-037
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService {
  constructor(
    private readonly noticeService: BusinessPartnerPortalNoticeNotificationService,
    // Cycle with the mover through the producer: see the producer constructor.
    @Inject(forwardRef(() => BusinessPartnerPortalExtractionStepTwoProducerService))
    private readonly stepTwoProducer: WrapperType<BusinessPartnerPortalExtractionStepTwoProducerService>,
    @Inject(forwardRef(() => BusinessPartnerPortalPurchaseInvoiceSendProducerService))
    private readonly sendProducer: WrapperType<BusinessPartnerPortalPurchaseInvoiceSendProducerService>,
  ) {}

  async main(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice,
    state: Pick<AutomationStateMachineStateSnapshot, 'code' | 'categoryCode'>,
  ): Promise<void> {
    if (
      state.code === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.EXTENSION_IN_PROGRESS
    ) {
      await this.stepTwoProducer.enqueue(invoice.id);
      return;
    }

    if (
      state.categoryCode === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.READY_TO_SEND
    ) {
      await this.sendProducer.enqueue(invoice.id);
      return;
    }

    if (!invoice.legalEntityId) {
      return;
    }

    if (state.code === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.SEND_ERROR) {
      await this.notify(invoice.legalEntityId, 'SAP_SEND_ERROR', invoice);
      return;
    }

    if (
      state.categoryCode !== BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.REVIEW ||
      STATES_WITH_OWN_NOTICE.includes(state.code)
    ) {
      return;
    }

    await this.notify(invoice.legalEntityId, 'INVOICE_IN_REVIEW', invoice);
  }

  private async notify(
    legalEntityId: string,
    noticeType: 'INVOICE_IN_REVIEW' | 'SAP_SEND_ERROR',
    invoice: BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice,
  ): Promise<void> {
    await this.noticeService.notify({
      legalEntityId,
      noticeType,
      invoice: {
        invoiceNumber: invoice.invoiceNumber,
        supplierLegalName: invoice.supplierLegalName ?? null,
        supplierTin: invoice.supplierTin ?? null,
        invoiceDate: invoice.invoiceDate ?? null,
        totalAmount: invoice.totalAmount,
        currencyCode: invoice.currencyCode ?? null,
      },
    });
  }
}
