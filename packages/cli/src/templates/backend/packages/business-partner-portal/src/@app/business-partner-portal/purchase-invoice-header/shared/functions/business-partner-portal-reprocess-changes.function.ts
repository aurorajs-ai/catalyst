import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '../services/business-partner-portal-purchase-invoice-header-issue.types.js';
import type { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput } from '../services/business-partner-portal-purchase-invoice-header-state-mover.service.js';

type Changes = Required<
  Pick<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput, 'issueChanges'>
>;

/**
 * What the manual transition into `EXTRACTED` writes in its own transaction: a person reviewed the
 * invoice, so the issues the system cannot check again (`DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`,
 * `EXTENDING_FAILED`) and the ones of `ERROR` (`TIMEOUT`, `SEND_ERP_ERROR`, held only by an invoice
 * leaving it) go, and the step 2 discrepancies are emptied. The issues a check owns stay: the next
 * `PROCESSING` sets or clears them. An automatic move into `EXTRACTED` writes none of this.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
 */
export function businessPartnerPortalReprocessChanges(): Changes &
  Required<Pick<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput, 'invoiceChanges'>> {
  return {
    invoiceChanges: { stepTwoDiscrepancies: [] },
    issueChanges: {
      remove: [
        ISSUE.DOUBTFUL_DOCUMENT,
        ISSUE.EXTRACTION_FAILED,
        ISSUE.EXTENDING_FAILED,
        ISSUE.TIMEOUT,
        ISSUE.SEND_ERP_ERROR,
      ],
    },
  };
}

/**
 * What the manual repeat of step 2 (`IN_REVIEW` to `EXTENDING`) writes: the failure it repeats goes.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
 */
export function businessPartnerPortalRepeatStepTwoChanges(): Changes {
  return { issueChanges: { remove: [ISSUE.EXTENDING_FAILED] } };
}
