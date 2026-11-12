export interface BusinessPartnerPortalInvoiceOcrInput {
  content: Buffer;
  // The media type the document was stored with: the model reads PDF and images.
  mediaType: string;
  extraFieldNames: readonly string[];
  // Tin of the legal entity the document belongs to; null when the document has none or it no
  // longer exists. It is OUR id, so it is never the supplier's.
  legalEntityTin: string | null;
}

// What the model decided about the document. `needsReview` is the model's own request for a human
// look; the code adds its own doubt checks on top (BR-BPP-SUPPLIER-DOCUMENT-027).
export interface BusinessPartnerPortalInvoiceOcrClassification {
  isInvoice: boolean;
  needsReview: boolean;
  reviewReason: string | null;
}

// Each value is the text the provider read: the country is NOT converted to any code here.
export interface BusinessPartnerPortalInvoiceOcrAddress {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postalCode: string | null;
  province: string | null;
  country: string | null;
}

export interface BusinessPartnerPortalInvoiceOcrHeader {
  supplierTaxId: string | null;
  supplierName: string | null;
  // Null as a whole when the provider read no supplier address.
  supplierAddress: BusinessPartnerPortalInvoiceOcrAddress | null;
  customerTaxId: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  paymentTerms: string | null;
  currencyCode: string | null;
  subtotal: number | null;
  totalTax: number | null;
  total: number | null;
}

export interface BusinessPartnerPortalInvoiceOcrLine {
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
  taxRate: number | null;
}

export interface BusinessPartnerPortalInvoiceOcrTax {
  rate: number | null;
  taxableAmount: number | null;
  taxAmount: number | null;
}

export interface BusinessPartnerPortalInvoiceOcrExtraField {
  name: string;
  value: string;
}

// Which model read the document and with which prompt, so a later prompt can be measured against
// the values people accepted (BR-BPP-PURCHASE-INVOICE-HEADER-069).
export interface BusinessPartnerPortalInvoiceOcrReading {
  model: string;
  promptVersion: string;
}

export interface BusinessPartnerPortalInvoiceOcrResult {
  classification: BusinessPartnerPortalInvoiceOcrClassification;
  header: BusinessPartnerPortalInvoiceOcrHeader;
  lines: BusinessPartnerPortalInvoiceOcrLine[];
  taxes: BusinessPartnerPortalInvoiceOcrTax[];
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  reading: BusinessPartnerPortalInvoiceOcrReading;
  // Opaque JSON: the provider's complete response, kept for the consumer to persist.
  rawResponse: Record<string, unknown>;
}
