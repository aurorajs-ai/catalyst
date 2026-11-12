import type { BusinessPartnerPortalExtractionStepTwoReconciliationAction } from './business-partner-portal-extraction-step-two.types.js';

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_OUTCOME = {
  CONFIRMED: 'CONFIRMED',
  APPLIED: 'APPLIED',
  INVALID_ARITHMETIC: 'INVALID_ARITHMETIC',
  KEPT_HUMAN_CORRECTION: 'KEPT_HUMAN_CORRECTION',
  SUPERSEDED: 'SUPERSEDED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  UNREADABLE: 'UNREADABLE',
} as const;

export type BusinessPartnerPortalExtractionStepTwoActionOutcome =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_OUTCOME)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_OUTCOME];

/** An action as the model answered it, plus what the code decided about it. */
export interface BusinessPartnerPortalExtractionStepTwoEvaluatedAction extends BusinessPartnerPortalExtractionStepTwoReconciliationAction {
  outcome: BusinessPartnerPortalExtractionStepTwoActionOutcome;
}

export interface BusinessPartnerPortalExtractionStepTwoActionEvaluation {
  actions: BusinessPartnerPortalExtractionStepTwoEvaluatedAction[];
  /** The header columns to write, by code, already typed: only what an APPLIED action changed. */
  changes: Record<string, string | number>;
}
