import { ConflictException } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY } from '../services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';

// Only a review or an error leaves the data to a person; in any other state the pipeline, a hold or
// the record of what was sent owns the invoice. The lock depends on the state alone, never on issues.
const EDITABLE_CATEGORIES: readonly string[] = [
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.REVIEW,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.ERROR,
];

/**
 * Rejects the edition of an invoice whose current state does not belong to the `REVIEW` or `ERROR`
 * category. The invoice must be loaded with `relations: { state: { relations: { category: true } } }`:
 * an absent category is rejected too, so the lock never opens by omission.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-057
 */
export function businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(purchaseInvoiceHeader: {
  invoiceNumber: string;
  state?: { category?: { code: string } | null } | null;
}): void {
  const categoryCode = purchaseInvoiceHeader.state?.category?.code;

  if (!categoryCode || !EDITABLE_CATEGORIES.includes(categoryCode)) {
    // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
    throw new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      message: `BusinessPartnerPortalPurchaseInvoiceHeader ${purchaseInvoiceHeader.invoiceNumber} is in category ${categoryCode ?? 'unknown'} and cannot be edited`,
      translation: 'business-partner-portal.error.purchaseInvoiceNotEditable',
      params: { invoiceNumber: purchaseInvoiceHeader.invoiceNumber },
    });
  }
}
