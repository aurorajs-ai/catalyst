/**
 * What the processing job carries: the invoice id and nothing else. The job reads everything it
 * decides on from the stored invoice.
 */
export interface BusinessPartnerPortalPurchaseInvoiceProcessingJobPayload {
  invoiceId: string;
}
