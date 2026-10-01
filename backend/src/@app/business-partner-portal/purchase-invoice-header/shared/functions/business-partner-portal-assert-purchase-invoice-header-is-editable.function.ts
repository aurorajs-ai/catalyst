import { ConflictException } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY } from '../services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';

// Once an invoice is sent to SAP or archived, the portal copy is the record of what was sent.
const LOCKED_CATEGORIES: readonly string[] = [
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.SENT,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.ARCHIVED,
];

/**
 * Rejects the edition of an invoice whose current state belongs to a locked category (sent or
 * archived). The invoice must be loaded with `relations: { state: { relations: { category: true } } }`:
 * without it the state is absent and nothing is rejected.
 */
export function businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(purchaseInvoiceHeader: {
  invoiceNumber: string;
  state?: { category?: { code: string } | null } | null;
}): void {
  const categoryCode = purchaseInvoiceHeader.state?.category?.code;

  if (categoryCode && LOCKED_CATEGORIES.includes(categoryCode)) {
    // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
    throw new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      message: `BusinessPartnerPortalPurchaseInvoiceHeader ${purchaseInvoiceHeader.invoiceNumber} is in category ${categoryCode} and cannot be edited`,
      translation: 'business-partner-portal.error.purchaseInvoiceNotEditable',
      params: { invoiceNumber: purchaseInvoiceHeader.invoiceNumber },
    });
  }
}
