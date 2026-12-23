// Leaf paths: the barrel re-exports no producer (and a producer reaches the mover, which reaches this service).
import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import type { WrapperType } from '@aurorajs.dev/core-back';
import type { AutomationStateMachineStateSnapshot } from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_APPROVED_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceApprovedEvent,
} from './business-partner-portal-purchase-invoice-approved.event.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from './business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

const CATEGORY = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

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
  issues: string[];
}

type NoticeType =
  | 'INVOICE_IN_REVIEW'
  | 'SAP_SEND_ERROR'
  | 'BLOCKED_WITHOUT_SUPPLIER'
  | 'DUPLICATE_INVOICE'
  | 'SUPPLIER_TIN_MISMATCH';

// The review issues that have a notice of their own (PRD F13); any other review reason is announced
// by `INVOICE_IN_REVIEW`.
const REVIEW_NOTICE_OF_ISSUE: Readonly<Record<string, NoticeType>> = {
  [ISSUE.WITHOUT_SUPPLIER]: 'BLOCKED_WITHOUT_SUPPLIER',
  [ISSUE.DUPLICATED]: 'DUPLICATE_INVOICE',
  [ISSUE.SUPPLIER_TIN_MISMATCH]: 'SUPPLIER_TIN_MISMATCH',
};

/**
 * What entering a state implies for the invoice. The single place that decides it, so every caller
 * that moves an invoice (the extraction completion, the processing job, the transition operation,
 * the business table actions) reuses it. Entering `EXTENDING` enqueues the step 2 job; entering
 * `EXTRACTED` enqueues the processing job; entering a state of category `READY_TO_SEND` (the
 * category, not a state code: a client may configure more than one) enqueues the send job; entering
 * `APPROVED` also announces it, without waiting for what listens; entering
 * a review state sends one notice per issue that has its own, or `INVOICE_IN_REVIEW` when none has;
 * entering `ERROR` with `SEND_ERP_ERROR` sends the send-error notice (`TIMEOUT` sends none). Call it
 * AFTER the transaction that wrote the state commits: a notice must not announce a move that rolled
 * back, and a job must not see the invoice before it moved.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-053
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-050
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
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
    private readonly processingProducer: BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async main(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice,
    state: Pick<AutomationStateMachineStateSnapshot, 'code' | 'categoryCode'>,
  ): Promise<void> {
    if (state.code === STATE.EXTENDING) {
      await this.stepTwoProducer.enqueue(invoice.id);
      return;
    }

    if (state.code === STATE.EXTRACTED) {
      await this.processingProducer.enqueue(invoice.id);
      return;
    }

    if (state.code === STATE.APPROVED) {
      this.eventEmitter.emit(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_APPROVED_EVENT, {
        invoiceId: invoice.id,
      } satisfies BusinessPartnerPortalPurchaseInvoiceApprovedEvent);
    }

    if (state.categoryCode === CATEGORY.READY_TO_SEND) {
      await this.sendProducer.enqueue(invoice.id);
      return;
    }

    if (!invoice.legalEntityId) {
      return;
    }

    if (state.code === STATE.ERROR && invoice.issues.includes(ISSUE.SEND_ERP_ERROR)) {
      await this.notify(invoice.legalEntityId, 'SAP_SEND_ERROR', invoice);
      return;
    }

    if (state.categoryCode !== CATEGORY.REVIEW) {
      return;
    }

    const ownNotices = invoice.issues.flatMap((issue) => REVIEW_NOTICE_OF_ISSUE[issue] ?? []);

    for (const noticeType of ownNotices.length > 0 ? ownNotices : ['INVOICE_IN_REVIEW' as const]) {
      await this.notify(invoice.legalEntityId, noticeType, invoice);
    }
  }

  private async notify(
    legalEntityId: string,
    noticeType: NoticeType,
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
