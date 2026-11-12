/** The header fields a doubtful invoice can be missing: the key fields of the doubt check. */
export const BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES = [
  'supplierInvoiceNumber',
  'invoiceDate',
  'totalAmount',
] as const;

export type BusinessPartnerPortalDoubtKeyFieldCode =
  (typeof BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES)[number];

export const BUSINESS_PARTNER_PORTAL_DOUBT_REASON = {
  MODEL_NEEDS_REVIEW: 'MODEL_NEEDS_REVIEW',
  KEY_FIELD_MISSING: 'KEY_FIELD_MISSING',
  TOTALS_MISMATCH: 'TOTALS_MISMATCH',
  OPERATION_INVALID: 'OPERATION_INVALID',
  NOT_RECONCILED: 'NOT_RECONCILED',
} as const;

export type BusinessPartnerPortalDoubtReasonCode =
  (typeof BUSINESS_PARTNER_PORTAL_DOUBT_REASON)[keyof typeof BUSINESS_PARTNER_PORTAL_DOUBT_REASON];

/**
 * Why an invoice is doubtful, as stored in `extractedData.doubt.reasons` (one entry per reason).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 */
export type BusinessPartnerPortalDoubtReason =
  | { code: 'MODEL_NEEDS_REVIEW'; reviewReason: string | null }
  | { code: 'KEY_FIELD_MISSING'; field: BusinessPartnerPortalDoubtKeyFieldCode }
  | { code: 'TOTALS_MISMATCH'; taxBase: number; taxAmount: number; total: number }
  | {
      code: 'OPERATION_INVALID';
      field: string;
      operands: number[];
      operator: string;
      result: number;
    }
  | { code: 'NOT_RECONCILED'; humanReviewReason: string | null };
