export interface BusinessPartnerPortalInvoiceOcrInput {
  content: Buffer;
  // Decides how the document reaches the provider (a PDF or an image).
  mediaType: string;
  extraFieldNames: readonly string[];
}

// What the model concluded about the document. The consumer's doubt check decides the final
// classification; `needsReview` and `reviewReason` are one of its inputs.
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

// The model and the prompt version that produced a reading, so a new prompt can be measured later.
export interface BusinessPartnerPortalInvoiceOcrReader {
  model: string;
  promptVersion: string;
}

export interface BusinessPartnerPortalInvoiceOcrResult {
  classification: BusinessPartnerPortalInvoiceOcrClassification;
  header: BusinessPartnerPortalInvoiceOcrHeader;
  lines: BusinessPartnerPortalInvoiceOcrLine[];
  taxes: BusinessPartnerPortalInvoiceOcrTax[];
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  reader: BusinessPartnerPortalInvoiceOcrReader;
  // Opaque JSON: the model's parsed answer, kept for the consumer to persist.
  reading: Record<string, unknown>;
}
