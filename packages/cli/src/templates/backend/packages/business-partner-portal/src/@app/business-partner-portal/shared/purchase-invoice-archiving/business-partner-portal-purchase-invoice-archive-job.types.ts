/**
 * What the archive job carries: the invoice id and nothing else. The job rebuilds the payload from
 * persisted data on every attempt, so a retry after a restart archives what is stored now.
 */
export interface BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload {
  invoiceId: string;
}
