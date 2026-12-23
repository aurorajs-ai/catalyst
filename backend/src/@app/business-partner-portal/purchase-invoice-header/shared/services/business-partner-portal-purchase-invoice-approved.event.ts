/** Emitted after the move of an invoice to `APPROVED` committed. */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_APPROVED_EVENT =
  'businessPartnerPortal.purchaseInvoiceHeader.approved';

export interface BusinessPartnerPortalPurchaseInvoiceApprovedEvent {
  invoiceId: string;
}
