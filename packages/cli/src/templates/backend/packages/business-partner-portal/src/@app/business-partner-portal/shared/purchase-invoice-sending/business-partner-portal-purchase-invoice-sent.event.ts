/**
 * Emitted after the transaction of a confirmed send committed: the archive listener starts the
 * archive of the invoice with it (`purchase-invoice-archiving`).
 * Never emitted for a failed send, for a job that skips, or when the transaction rolls back. It is
 * not `@EmitEvent` because its emitter is the send worker, not a handler with a formatted result.
 */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT =
  'businessPartnerPortal.purchaseInvoiceHeader.sentToErp';

export interface BusinessPartnerPortalPurchaseInvoiceSentEvent {
  invoiceId: string;
  legalEntityId: string | null;
  /** The acknowledgement id the adapter returned, also stored in the invoice `externalId`. */
  externalId: string;
}
