export interface BusinessPartnerPortalInvoiceOcrInput {
  content: Buffer;
  extraFieldNames: readonly string[];
}

export interface BusinessPartnerPortalInvoiceOcrClassification {
  isInvoice: boolean;
  confidence: number;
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
  confidence: number;
}

export interface BusinessPartnerPortalInvoiceOcrTableRow {
  isHeader: boolean;
  cells: string[];
}

export interface BusinessPartnerPortalInvoiceOcrTable {
  pageNumbers: number[];
  columnCount: number;
  rows: BusinessPartnerPortalInvoiceOcrTableRow[];
}

export interface BusinessPartnerPortalInvoiceOcrResult {
  classification: BusinessPartnerPortalInvoiceOcrClassification;
  header: BusinessPartnerPortalInvoiceOcrHeader;
  lines: BusinessPartnerPortalInvoiceOcrLine[];
  taxes: BusinessPartnerPortalInvoiceOcrTax[];
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  tables: BusinessPartnerPortalInvoiceOcrTable[];
  // Opaque JSON: the provider's complete response, kept for the consumer to persist.
  rawResponse: Record<string, unknown>;
}
