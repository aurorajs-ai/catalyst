/** Who triggered a copy from the masters: recorded in the detail of its trace line. */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN = {
  /** Extraction completed and the invoice reached `EXTRACTED`. */
  IDENTIFICATION: 'IDENTIFICATION',
  /** A user assigned the supplier or the legal entity. */
  MANUAL_ASSIGNMENT: 'MANUAL_ASSIGNMENT',
  /** Every later run of the steps (manual entry into `EXTRACTED`, master release). */
  RE_IDENTIFICATION: 'RE_IDENTIFICATION',
  /** The rules-engine action `ASSOCIATE_TO_SUPPLIER` assigned the supplier. */
  RULES_ENGINE: 'RULES_ENGINE',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN];

export type BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus =
  'KEPT' | 'ASSIGNED_BY_CHANNEL' | 'ASSIGNED_BY_TIN' | 'ASSIGNED_BY_RULE' | 'SEVERAL' | 'NOT_FOUND';

export type BusinessPartnerPortalPurchaseInvoiceIdentificationLegalEntityStatus =
  'KEPT' | 'ASSIGNED_BY_TIN' | 'WITHOUT_LEGAL_ENTITY';

/**
 * What the resolve step reports and the verdict step consumes: the only input the verdict needs.
 * It is the seam where the rules-engine evaluation sits between both steps: when an
 * `ASSOCIATE_TO_SUPPLIER` action of the supplier-identification table assigned the supplier, the
 * pipeline sets `supplier.status` to `ASSIGNED_BY_RULE` and `supplier.tinMismatch` to null, so the
 * verdict neither blocks nor warns. It is also what a first pass records in its
 * `EXTRACTION_STEP_TWO_REQUESTED` trace when it pauses for step 2, together with whether a rule
 * associated the supplier, so `resume` rebuilds the verdict input without resolving again.
 */
export interface BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome {
  invoiceId: string;
  /** The legal entity the invoice ends with, the one the notices go to. */
  legalEntityId: string | null;
  supplier: {
    status: BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus;
    /** PORTAL channel supplier assigned although the CIF read does not match its tin. */
    tinMismatch: { readTin: string; supplierTin: string | null } | null;
  };
  legalEntity: {
    status: BusinessPartnerPortalPurchaseInvoiceIdentificationLegalEntityStatus;
    /** The customer CIF as read, before the copy overwrote it. */
    readTin: string | null;
  };
}
