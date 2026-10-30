import { OnEvent } from '@nestjs/event-emitter';
import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';

/**
 * Event emitted once a purchase invoice has been born from an extracted supplier document and its
 * transaction has committed (PRD F4/F5). Client extensions complete the fields the standard model
 * does not carry before identification and the rules engine run.
 *
 * Extensions MUST listen with `BusinessPartnerPortalOnPurchaseInvoiceExtracted`, never with a plain
 * `@OnEvent`: Nest swallows and logs a listener error by default, so the flow would never see it
 * and the invoice would not go to review.
 *
 * The flow invokes every listener and waits for ALL of them to settle (`Promise.allSettled`)
 * before it moves the invoice to `EXTRACTED`. It does not use `emitAsync` because that rejects at
 * the first failing listener while the others still run.
 */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT =
  'businessPartnerPortal.purchaseInvoiceHeader.extracted';

/** Listener decorator for extensions: a failure reaches the flow instead of being swallowed. */
export const BusinessPartnerPortalOnPurchaseInvoiceExtracted = (): MethodDecorator =>
  OnEvent(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT, { suppressErrors: false });

export interface BusinessPartnerPortalPurchaseInvoiceExtractedPayload {
  purchaseInvoiceHeaderId: string;
  /** The configured extra fields the OCR found, with the value and confidence it read. */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  /** The configured extra field names the OCR did NOT find. */
  missingExtraFieldNames: string[];
}
