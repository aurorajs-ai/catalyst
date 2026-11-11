export interface BusinessPartnerPortalInvoiceOcrInput {
  content: Buffer;
  extraFieldNames: readonly string[];
  // Tin of the legal entity the document belongs to; null when the document has none or it no
  // longer exists. It is OUR id, so it is never the supplier's.
  legalEntityTin: string | null;
}

export interface BusinessPartnerPortalInvoiceOcrClassification {
  isInvoice: boolean;
  confidence: number;
}

// One key per value field of the entity, so a value field added without its confidence does not
// compile. 0..1 as the provider gives it; null when the provider gave none.
export type BusinessPartnerPortalInvoiceOcrConfidence<TEntity> = {
  [TKey in Exclude<keyof TEntity, 'confidence'>]: number | null;
};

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
  confidence: BusinessPartnerPortalInvoiceOcrConfidence<BusinessPartnerPortalInvoiceOcrHeader>;
}

export interface BusinessPartnerPortalInvoiceOcrLine {
  description: string | null;
  quantity: number | null;
  unitPrice: number | null;
  amount: number | null;
  taxRate: number | null;
  confidence: BusinessPartnerPortalInvoiceOcrConfidence<BusinessPartnerPortalInvoiceOcrLine>;
}

export interface BusinessPartnerPortalInvoiceOcrTax {
  rate: number | null;
  taxableAmount: number | null;
  taxAmount: number | null;
  confidence: BusinessPartnerPortalInvoiceOcrConfidence<BusinessPartnerPortalInvoiceOcrTax>;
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
