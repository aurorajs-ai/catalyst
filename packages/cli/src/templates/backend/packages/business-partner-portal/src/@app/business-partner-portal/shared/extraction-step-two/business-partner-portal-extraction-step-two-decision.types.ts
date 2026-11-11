import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoRequestedField } from './business-partner-portal-extraction-step-two.types.js';

/**
 * A field step 2 reads: what the model is told, plus what the reconciliation and the check need.
 * It has no `valueType` yet: the decision is taken before the custom field definitions are read.
 */
export interface BusinessPartnerPortalExtractionStepTwoDecisionField extends Omit<
  BusinessPartnerPortalExtractionStepTwoRequestedField,
  'valueType'
> {
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  isRequired: boolean;
}

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND = {
  PROFILE_FIELD: 'PROFILE_FIELD',
  LOW_CONFIDENCE: 'LOW_CONFIDENCE',
  DOUBT_CAUSE: 'DOUBT_CAUSE',
} as const;

interface BusinessPartnerPortalExtractionStepTwoReasonBase {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}

export interface BusinessPartnerPortalExtractionStepTwoProfileFieldReason extends BusinessPartnerPortalExtractionStepTwoReasonBase {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.PROFILE_FIELD;
}

export interface BusinessPartnerPortalExtractionStepTwoLowConfidenceReason extends BusinessPartnerPortalExtractionStepTwoReasonBase {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.LOW_CONFIDENCE;
  /** The lowest step 1 confidence of the field (a LINE field is read on every position). */
  confidence: number;
}

/** A key field of a doubtful document: asked whatever its confidence is against the step 2 threshold. */
export interface BusinessPartnerPortalExtractionStepTwoDoubtCauseReason extends BusinessPartnerPortalExtractionStepTwoReasonBase {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.DOUBT_CAUSE;
}

export type BusinessPartnerPortalExtractionStepTwoReason =
  | BusinessPartnerPortalExtractionStepTwoProfileFieldReason
  | BusinessPartnerPortalExtractionStepTwoLowConfidenceReason
  | BusinessPartnerPortalExtractionStepTwoDoubtCauseReason;

export interface BusinessPartnerPortalExtractionStepTwoDecision {
  isNeeded: boolean;
  requestedFields: BusinessPartnerPortalExtractionStepTwoDecisionField[];
  reasons: BusinessPartnerPortalExtractionStepTwoReason[];
}
