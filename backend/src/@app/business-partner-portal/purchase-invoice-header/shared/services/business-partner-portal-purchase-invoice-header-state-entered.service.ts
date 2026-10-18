import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import type { AutomationStateMachineStateSnapshot } from '@bridges/automation/state-machine/index.js';
import { Injectable } from '@nestjs/common';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

/** The invoice fields this service reads: what the notice shows plus who to notify. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice {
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
 * that moves an invoice (the transition operation, the rules engine `MOVE_TO_STATE`) reuses it.
 * Call it AFTER the transaction that wrote the state commits: a notice must not announce a move
 * that rolled back.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService {
  constructor(private readonly noticeService: BusinessPartnerPortalNoticeNotificationService) {}

  async main(
    invoice: BusinessPartnerPortalPurchaseInvoiceHeaderEnteredInvoice,
    state: Pick<AutomationStateMachineStateSnapshot, 'code' | 'categoryCode'>,
  ): Promise<void> {
    if (
      state.categoryCode !== BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.REVIEW ||
      STATES_WITH_OWN_NOTICE.includes(state.code) ||
      !invoice.legalEntityId
    ) {
      return;
    }

    await this.noticeService.notify({
      legalEntityId: invoice.legalEntityId,
      noticeType: 'INVOICE_IN_REVIEW',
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
