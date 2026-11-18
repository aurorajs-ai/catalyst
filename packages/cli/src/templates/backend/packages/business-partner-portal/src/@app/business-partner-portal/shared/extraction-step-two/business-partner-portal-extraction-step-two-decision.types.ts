import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalDoubtReviewDecision } from './business-partner-portal-extraction-doubt.types.js';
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
} as const;

interface BusinessPartnerPortalExtractionStepTwoReasonBase {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}

export interface BusinessPartnerPortalExtractionStepTwoProfileFieldReason extends BusinessPartnerPortalExtractionStepTwoReasonBase {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.PROFILE_FIELD;
}

export type BusinessPartnerPortalExtractionStepTwoReason =
  BusinessPartnerPortalExtractionStepTwoProfileFieldReason;

export interface BusinessPartnerPortalExtractionStepTwoDecision {
  /** Profile fields to read, or a doubtful invoice that has not been resolved. */
  isNeeded: boolean;
  requestedFields: BusinessPartnerPortalExtractionStepTwoDecisionField[];
  reasons: BusinessPartnerPortalExtractionStepTwoReason[];
  /** The document is doubtful and nobody resolved the doubt: it always ends in review. */
  isDoubtUnresolved: boolean;
  /** Set only when the doubt review is still to be asked (`extractedData.doubt.review` is null). */
  doubtReview: BusinessPartnerPortalDoubtReviewDecision | null;
}
