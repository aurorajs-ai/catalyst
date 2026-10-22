/** The file of the invoice as the portal stores it, read in memory for the archive. */
export interface BusinessPartnerPortalPurchaseInvoiceArchiveFile {
  content: Buffer;
  originFilename: string;
  extension: string;
  mimetype: string;
}

/**
 * What the portal hands to the archive port: a neutral snapshot read from persisted data on every
 * attempt. The codes are the ERP ones the portal keeps in `externalId` (supplier, legal entity) and
 * the code of the payment method; how they become a folder layout is the adapter's business, so the
 * portal knows nothing of the archive (Anti-Corruption Layer). Dates travel as `YYYY-MM-DD`.
 */
export interface BusinessPartnerPortalPurchaseInvoiceArchivePayload {
  invoiceId: string;
  invoiceDate: string;
  supplierInvoiceNumber: string | null;
  supplierExternalId: string;
  legalEntityId: string;
  legalEntityExternalId: string;
  paymentMethodCode: string | null;
  file: BusinessPartnerPortalPurchaseInvoiceArchiveFile;
}
