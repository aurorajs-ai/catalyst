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
  REASON_UNANSWERED: 'REASON_UNANSWERED',
  LINE_TAX_CORRECTION_REJECTED: 'LINE_TAX_CORRECTION_REJECTED',
  TAX_BREAKDOWN_REMOVAL_REJECTED: 'TAX_BREAKDOWN_REMOVAL_REJECTED',
} as const;

/**
 * Why the code did not apply the line tax corrections the doubt review proposed
 * (`LINE_TAX_CORRECTION_REJECTED`): nothing is applied when any one condition fails.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
export const BUSINESS_PARTNER_PORTAL_LINE_TAX_REJECTION_CAUSE = {
  NO_SUPPLIER: 'NO_SUPPLIER',
  NO_PRINTED_FIGURES: 'NO_PRINTED_FIGURES',
  UNKNOWN_POSITION: 'UNKNOWN_POSITION',
  TAX_NOT_IN_CATALOG: 'TAX_NOT_IN_CATALOG',
  CONVERSION_UNMATCHED: 'CONVERSION_UNMATCHED',
  ROW_BASE_MISMATCH: 'ROW_BASE_MISMATCH',
  TOTAL_MISMATCH: 'TOTAL_MISMATCH',
  HUMAN_CORRECTION: 'HUMAN_CORRECTION',
} as const;

export type BusinessPartnerPortalLineTaxRejectionCause =
  (typeof BUSINESS_PARTNER_PORTAL_LINE_TAX_REJECTION_CAUSE)[keyof typeof BUSINESS_PARTNER_PORTAL_LINE_TAX_REJECTION_CAUSE];

/**
 * Why the code did not remove the tax breakdown rows the doubt review proposed
 * (`TAX_BREAKDOWN_REMOVAL_REJECTED`): nothing is removed when any one condition fails.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
export const BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE = {
  UNKNOWN_BREAKDOWN: 'UNKNOWN_BREAKDOWN',
  HUMAN_CORRECTION: 'HUMAN_CORRECTION',
  TOTALS_MISMATCH: 'TOTALS_MISMATCH',
} as const;

export type BusinessPartnerPortalTaxBreakdownRemovalRejectionCause =
  (typeof BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE)[keyof typeof BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE];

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
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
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
  | { code: 'NOT_RECONCILED'; humanReviewReason: string | null }
  /**
   * The doubt review gave no answer, backed by the document, to the reason at `reasonIndex`;
   * `askedReason` is the code of that reason (never `reason`: the review warning detail already
   * uses that key for the code of this entry).
   */
  | {
      code: 'REASON_UNANSWERED';
      reasonIndex: number;
      askedReason: BusinessPartnerPortalDoubtReasonCode;
      explanation: string | null;
    }
  /** The line tax corrections of the review were not applied; `detail` says which figure failed. */
  | {
      code: 'LINE_TAX_CORRECTION_REJECTED';
      cause: BusinessPartnerPortalLineTaxRejectionCause;
      detail: string | null;
    }
  /** The tax breakdown rows the review proposed to remove were not removed; `detail` says why. */
  | {
      code: 'TAX_BREAKDOWN_REMOVAL_REJECTED';
      cause: BusinessPartnerPortalTaxBreakdownRemovalRejectionCause;
      detail: string | null;
    };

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
 * The answer of the doubt review to ONE reason of the request, by its 0-based position in the
 * list the model was given. `answered` is false when the document does not settle the reason;
 * `explanation` quotes the literal fragments of the document that settle it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
export interface BusinessPartnerPortalDoubtReasonAnswer {
  reasonIndex: number;
  answered: boolean;
  explanation: string;
}

/**
 * A line tax rate the model proposes to change. The code validates the whole set and applies it
 * all or nothing; `to` is a percentage, null meaning the line carries no tax. The rate the line
 * had comes from the stored position, never from the model; `evidence` holds the literal fragments
 * of the document that justify it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
export interface BusinessPartnerPortalLineTaxCorrection {
  positionNumber: number;
  to: number | null;
  evidence: string;
}

/**
 * A row of the first reading's tax breakdown that is not a tax (for example a printed line that
 * only repeats discounts already inside other bases), numbered like the rows the model was given.
 * The code validates the whole set against the header totals and removes all of it or none;
 * `evidence` holds the literal printed fragments.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
export interface BusinessPartnerPortalRemovedTaxBreakdown {
  breakdownNumber: number;
  evidence: string;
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
  reasonAnswers: BusinessPartnerPortalDoubtReasonAnswer[];
  lineTaxCorrections: BusinessPartnerPortalLineTaxCorrection[];
  removedTaxBreakdowns: BusinessPartnerPortalRemovedTaxBreakdown[];
}

/** A row of the printed tax summary, as step 1 read it. */
export interface BusinessPartnerPortalPrintedTaxRow {
  kind: string;
  rate: number | null;
  taxableAmount: number | null;
  taxAmount: number | null;
}

/** What the decision knows of the doubt review; the context adds the printed summary and catalog. */
export type BusinessPartnerPortalDoubtReviewDecision = Pick<
  BusinessPartnerPortalDoubtReviewRequest,
  'reasons' | 'stepOneReading'
>;

/**
 * What the model is told to review: why the invoice is doubtful, what step 1 read, the printed tax
 * summary and, only for an invoice with a located supplier, the percentages of the tax catalog of
 * its country (`null` otherwise: the model is not asked for line tax corrections).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
export interface BusinessPartnerPortalDoubtReviewRequest {
  reasons: BusinessPartnerPortalDoubtReason[];
  stepOneReading: Record<string, unknown>;
  printedTaxSummary: BusinessPartnerPortalPrintedTaxRow[];
  catalogTaxPercentages: number[] | null;
}

/** The `extractedData.doubt` block. */
export interface BusinessPartnerPortalExtractedDoubt {
  reasons: BusinessPartnerPortalDoubtReason[];
  review: BusinessPartnerPortalDoubtReview | null;
}
