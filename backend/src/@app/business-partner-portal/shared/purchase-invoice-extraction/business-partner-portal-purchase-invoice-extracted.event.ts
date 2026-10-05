import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';

/**
 * Event emitted once a purchase invoice has been born from an extracted supplier document and its
 * transaction has committed (PRD F4/F5). Client extensions listen with `@OnEvent` to complete the
 * fields the standard model does not carry before identification and the rules engine run.
 *
 * The flow awaits every listener (`emitAsync`) before it moves the invoice to `EXTRACTED`.
 * A listener that must make the flow react to its failure registers with
 * `@OnEvent(NAME, { suppressErrors: false })`: Nest swallows and logs a listener error by default,
 * so the flow would never see it and the invoice would not go to review.
 */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT =
  'businessPartnerPortal.purchaseInvoiceHeader.extracted';

export interface BusinessPartnerPortalPurchaseInvoiceExtractedPayload {
  purchaseInvoiceHeaderId: string;
  /** The configured extra fields the OCR found, with the value and confidence it read. */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  /** The configured extra field names the OCR did NOT find. */
  missingExtraFieldNames: string[];
}
