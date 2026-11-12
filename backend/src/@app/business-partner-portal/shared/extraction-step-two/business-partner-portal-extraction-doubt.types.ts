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

/**
 * Why a numeric value of the doubt review was not applied (`OPERATION_INVALID`): the operation of
 * its action does not hold, it holds but its result is another number than the value written, or no
 * action names the field.
 */
export const BUSINESS_PARTNER_PORTAL_OPERATION_INVALID_CAUSE = {
  OPERATION_FALSE: 'OPERATION_FALSE',
  VALUE_NOT_RESULT: 'VALUE_NOT_RESULT',
  NO_OPERATION: 'NO_OPERATION',
} as const;

export type BusinessPartnerPortalOperationInvalidCause =
  (typeof BUSINESS_PARTNER_PORTAL_OPERATION_INVALID_CAUSE)[keyof typeof BUSINESS_PARTNER_PORTAL_OPERATION_INVALID_CAUSE];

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
      cause: BusinessPartnerPortalOperationInvalidCause;
      field: string;
      /** The operation of the action that should back the value; empty and null without one. */
      operands: number[];
      operator: string | null;
      result: number | null;
      /** The numeric value the review wrote and the code did not apply; null when it wrote none. */
      value: number | null;
    }
  | { code: 'NOT_RECONCILED'; humanReviewReason: string | null };

export const BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND = {
  CONFIRM: 'confirm',
  CORRECT: 'correct',
  DISCARD: 'discard',
  RECLASSIFY: 'reclassify',
} as const;

export type BusinessPartnerPortalDoubtReviewActionKind =
  (typeof BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND)[keyof typeof BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND];

/**
 * How the code checks the arithmetic of an action: `add` (the operands sum to the result),
 * `subtract` (the first operand minus the rest equals the result) or `none` (the single operand is
 * the figure copied as printed, so it equals the result).
 */
export const BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR = {
  ADD: 'add',
  SUBTRACT: 'subtract',
  NONE: 'none',
} as const;

export type BusinessPartnerPortalDoubtReviewOperator =
  (typeof BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR)[keyof typeof BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR];

export interface BusinessPartnerPortalDoubtReviewOperation {
  operands: number[];
  operator: BusinessPartnerPortalDoubtReviewOperator;
  result: number;
}

/**
 * One thing the doubt review did to a field, with the literal fragments of the document that
 * justify it. The evidence is for the person reading the document: code never verifies it.
 */
export interface BusinessPartnerPortalDoubtReviewAction {
  field: string;
  kind: BusinessPartnerPortalDoubtReviewActionKind;
  from: string | null;
  to: string | null;
  evidence: string[];
  explanation: string;
  operation: BusinessPartnerPortalDoubtReviewOperation;
}

/**
 * The doubt review of step 2 as stored in `extractedData.doubt.review`. It stays null until step 2
 * reviews the doubt, and is asked once per invoice.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 */
export interface BusinessPartnerPortalDoubtReview {
  actions: BusinessPartnerPortalDoubtReviewAction[];
  reconciled: boolean;
  humanReviewReason: string | null;
}

/** What the model is told to review: why the invoice is doubtful and what step 1 read. */
export interface BusinessPartnerPortalDoubtReviewRequest {
  reasons: BusinessPartnerPortalDoubtReason[];
  stepOneReading: Record<string, unknown>;
}

/** The `extractedData.doubt` block. */
export interface BusinessPartnerPortalExtractedDoubt {
  reasons: BusinessPartnerPortalDoubtReason[];
  review: BusinessPartnerPortalDoubtReview | null;
}
