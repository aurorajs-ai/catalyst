/**
 * What the send job carries: the invoice id and nothing else. The job rebuilds the snapshot from
 * persisted data on every attempt, so a retry after a restart sends what is stored now.
 */
export interface BusinessPartnerPortalPurchaseInvoiceSendJobPayload {
  invoiceId: string;
}
