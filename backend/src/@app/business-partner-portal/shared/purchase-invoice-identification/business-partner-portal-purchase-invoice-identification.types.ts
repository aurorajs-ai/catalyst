/** Who triggered a copy from the masters: recorded in the detail of its trace line. */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN = {
  /** The run at the end of extraction, in `RECEIVED`, that only feeds the step 2 profile. */
  IDENTIFICATION: 'IDENTIFICATION',
  /** A user assigned the supplier or the legal entity. */
  MANUAL_ASSIGNMENT: 'MANUAL_ASSIGNMENT',
  /** Every run in `PROCESSING`. */
  RE_IDENTIFICATION: 'RE_IDENTIFICATION',
  /** The rules-engine action `ASSOCIATE_TO_SUPPLIER` assigned the supplier. */
  RULES_ENGINE: 'RULES_ENGINE',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN];

export type BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus =
  | 'KEPT'
  | 'ASSIGNED_BY_CHANNEL'
  | 'ASSIGNED_BY_TIN'
  | 'ASSIGNED_BY_RULE'
  | 'TIN_MISMATCH'
  | 'SEVERAL'
  | 'NOT_FOUND';

export type BusinessPartnerPortalPurchaseInvoiceIdentificationLegalEntityStatus =
  'KEPT' | 'ASSIGNED_BY_TIN' | 'WITHOUT_LEGAL_ENTITY';

/**
 * What the resolve step reports and the verdict step consumes: the only input the verdict needs.
 * It travels in memory from resolve to verdict within one run. It is the seam where the
 * rules-engine evaluation sits between both steps: when an `ASSOCIATE_TO_SUPPLIER` action of the
 * supplier-identification table assigned the supplier, the pipeline sets `supplier.status` to
 * `ASSIGNED_BY_RULE` and `supplier.tinMismatch` to null, so the verdict sets no supplier issue.
 */
export interface BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome {
  invoiceId: string;
  /** The legal entity the invoice ends with, the one the notices go to. */
  legalEntityId: string | null;
  supplier: {
    status: BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus;
    /** The CIF read does not match the tin of the PORTAL channel supplier, which is not assigned. */
    tinMismatch: { readTin: string; supplierTin: string | null } | null;
  };
  legalEntity: {
    status: BusinessPartnerPortalPurchaseInvoiceIdentificationLegalEntityStatus;
    /** The customer CIF as read; resolve never overwrites it. */
    readTin: string | null;
  };
}
