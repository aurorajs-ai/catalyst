export interface BusinessPartnerPortalInvoiceOcrInput {
  content: Buffer;
  // The media type the document was stored with: the model reads PDF and images.
  mediaType: string;
  // Id of the supplier document, so a test case can read the same document again.
  documentReference: string;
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
  // Price before the discount of the line.
  unitPrice: number | null;
  // Discount or commission printed on the line, positive; absent counts as 0, and the step 1 mapper
  // always sets it (BR-BPP-SUPPLIER-DOCUMENT-041).
  discountAmount?: number;
  // Only when the invoice prints a percentage; absent or 0 otherwise.
  discountPercent?: number;
  // Net amount of the line, after its own discount.
  amount: number | null;
  taxRate: number | null;
}

// What a row of the printed tax summary is, in the vocabulary of the fiscal tax categories:
// TAX is VAT, IGIC or IPSI (also 0%, exempt and non-taxable rows); WITHHOLDING is a withholding
// such as IRPF; EQUIVALENCE_SURCHARGE is the recargo de equivalencia. A withholding or surcharge
// row repeats the base of the tax row it applies to.
export const BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND = {
  TAX: 'TAX',
  WITHHOLDING: 'WITHHOLDING',
  EQUIVALENCE_SURCHARGE: 'EQUIVALENCE_SURCHARGE',
} as const;

export type BusinessPartnerPortalInvoiceOcrTaxKind =
  (typeof BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND)[keyof typeof BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND];

export interface BusinessPartnerPortalInvoiceOcrTax {
  kind: BusinessPartnerPortalInvoiceOcrTaxKind;
  rate: number | null;
  taxableAmount: number | null;
  taxAmount: number | null;
}

export interface BusinessPartnerPortalInvoiceOcrExtraField {
  name: string;
  value: string;
}

// Which agent version read the document, in which run and with which model, so a later version can
// be measured against the values people accepted (BR-BPP-PURCHASE-INVOICE-HEADER-069).
export interface BusinessPartnerPortalInvoiceOcrReading {
  agent: string;
  /** `<major>.<minor>` of the agent version. */
  version: string;
  runId: string;
  model: string;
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
