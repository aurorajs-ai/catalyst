import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type {
  BusinessPartnerPortalExtractionStepTwoSnapshot,
  BusinessPartnerPortalExtractionStepTwoValues,
} from './business-partner-portal-extraction-step-two-values.types.js';

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME = {
  REPLACED: 'REPLACED',
  KEPT_HUMAN_CORRECTION: 'KEPT_HUMAN_CORRECTION',
  NOT_FOUND: 'NOT_FOUND',
  EQUAL: 'EQUAL',
} as const;

export type BusinessPartnerPortalExtractionStepTwoOutcome =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME];

/**
 * One entry of the `EXTRACTION_STEP_TWO_FIELDS_READ` trace: a header field once, a line field once
 * per stored position. `stepTwoValue` is the typed value, or the raw text when it could not be
 * converted to the field type.
 */
export interface BusinessPartnerPortalExtractionStepTwoFieldRead {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  positionId: string | null;
  positionNumber: number | null;
  stepOneValue: unknown;
  stepTwoValue: string | number | boolean | string[] | null;
  /** The codes of a MULTISELECT answer that match no active option: kept out of the value, recorded here. */
  discardedValues: string[];
  outcome: BusinessPartnerPortalExtractionStepTwoOutcome;
  /** True only when the extracted value and the step 2 value both exist and differ. */
  isDiscrepant: boolean;
}

/** An answer for a position the invoice does not have: never applied, only traced. */
export interface BusinessPartnerPortalExtractionStepTwoDroppedLine {
  positionNumber: number;
  code: string;
  value: string | string[] | null;
}

export interface BusinessPartnerPortalExtractionStepTwoPositionWrites extends BusinessPartnerPortalExtractionStepTwoValues {
  positionId: string;
  positionNumber: number;
}

/** The columns of a stored tax breakdown row to write, typed. */
export interface BusinessPartnerPortalExtractionStepTwoTaxBreakdownWrites {
  breakdownId: string;
  breakdownNumber: number;
  fixed: Record<string, number>;
}

/** The values to write, by code, typed: fixed ones through the invoice, custom ones through the store. */
export interface BusinessPartnerPortalExtractionStepTwoWrites {
  header: BusinessPartnerPortalExtractionStepTwoValues;
  positions: BusinessPartnerPortalExtractionStepTwoPositionWrites[];
  taxBreakdowns: BusinessPartnerPortalExtractionStepTwoTaxBreakdownWrites[];
}

/** One entry of the trace for a field of a stored tax breakdown row the doubt review set. */
export interface BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead {
  breakdownId: string;
  breakdownNumber: number;
  code: string;
  stepOneValue: unknown;
  stepTwoValue: number | null;
  outcome: BusinessPartnerPortalExtractionStepTwoOutcome;
  /** True only when the extracted value and the step 2 value both exist and differ. */
  isDiscrepant: boolean;
}

/** An answer for a tax breakdown row the invoice does not have: never applied, only traced. */
export interface BusinessPartnerPortalExtractionStepTwoDroppedTaxBreakdown {
  breakdownNumber: number;
  code: string;
  value: string | string[] | null;
}

export interface BusinessPartnerPortalExtractionStepTwoReconciliation {
  writes: BusinessPartnerPortalExtractionStepTwoWrites;
  /** A copy of the snapshot with each replaced value; null without a snapshot. */
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  entries: BusinessPartnerPortalExtractionStepTwoFieldRead[];
  droppedLines: BusinessPartnerPortalExtractionStepTwoDroppedLine[];
  /** The tax breakdown fields the doubt review set, row by row; empty without a review. */
  breakdownEntries: BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead[];
  droppedTaxBreakdowns: BusinessPartnerPortalExtractionStepTwoDroppedTaxBreakdown[];
}
