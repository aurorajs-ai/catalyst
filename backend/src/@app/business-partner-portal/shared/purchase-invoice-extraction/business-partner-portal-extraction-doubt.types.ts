export const BUSINESS_PARTNER_PORTAL_EXTRACTION_DOUBT_CODE = {
  MODEL_REQUESTED_REVIEW: 'MODEL_REQUESTED_REVIEW',
  MISSING_INVOICE_NUMBER: 'MISSING_INVOICE_NUMBER',
  MISSING_INVOICE_DATE: 'MISSING_INVOICE_DATE',
  MISSING_TOTAL: 'MISSING_TOTAL',
  TOTALS_DO_NOT_RECONCILE: 'TOTALS_DO_NOT_RECONCILE',
} as const;

export type BusinessPartnerPortalExtractionDoubtCode =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_DOUBT_CODE)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_DOUBT_CODE];

/**
 * One reason why a read invoice is doubtful, stored in `extractedData.doubtReasons`. `detail`
 * carries the figures of the reason: the model's review reason, or the read subtotal, tax amount,
 * total and their difference.
 */
export interface BusinessPartnerPortalExtractionDoubtReason {
  code: BusinessPartnerPortalExtractionDoubtCode;
  detail: Record<string, string | number | null>;
}
