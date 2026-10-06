/** Who triggered a copy from the masters: recorded in the detail of its trace line. */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN = {
  /** Extraction completed and the invoice reached `EXTRACTED`. */
  IDENTIFICATION: 'IDENTIFICATION',
  /** A user assigned the supplier or the legal entity. */
  MANUAL_ASSIGNMENT: 'MANUAL_ASSIGNMENT',
  /** Every later run of the steps (manual entry into `EXTRACTED`, master release). */
  RE_IDENTIFICATION: 'RE_IDENTIFICATION',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN];

export type BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus =
  | 'KEPT'
  | 'ASSIGNED_BY_CHANNEL'
  | 'ASSIGNED_BY_TIN'
  | 'SEVERAL'
  | 'NOT_FOUND';

export type BusinessPartnerPortalPurchaseInvoiceIdentificationLegalEntityStatus =
  | 'KEPT'
  | 'ASSIGNED_BY_TIN'
  | 'WITHOUT_LEGAL_ENTITY';

/**
 * What the resolve step reports and the verdict step consumes: the only input the verdict needs.
 * It is the seam where the CIF-equivalence rules (T-135) are inserted between both steps; such a
 * rule may set `supplier.tinMismatch` to null when it explains the divergence.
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
