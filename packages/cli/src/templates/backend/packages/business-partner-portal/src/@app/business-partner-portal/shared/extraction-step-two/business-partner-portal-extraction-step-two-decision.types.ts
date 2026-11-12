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
  DOUBTFUL: 'DOUBTFUL',
} as const;

export interface BusinessPartnerPortalExtractionStepTwoProfileFieldReason {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.PROFILE_FIELD;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}

/** The invoice's doubt is open: the reconciliation is asked, or the invoice ends in review. */
export interface BusinessPartnerPortalExtractionStepTwoDoubtfulReason {
  kind: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.DOUBTFUL;
}

export type BusinessPartnerPortalExtractionStepTwoReason =
  | BusinessPartnerPortalExtractionStepTwoProfileFieldReason
  | BusinessPartnerPortalExtractionStepTwoDoubtfulReason;

export interface BusinessPartnerPortalExtractionStepTwoDecision {
  /** Fields to read, or an open doubt to reconcile or to send to review. */
  isNeeded: boolean;
  /** The profile fields no successful run of this invoice requested yet. */
  requestedFields: BusinessPartnerPortalExtractionStepTwoDecisionField[];
  /** The doubt is open and no successful run of this invoice made the reconciliation. */
  isReconciliationRequested: boolean;
  /** The document is doubtful and nobody accepted the doubt. */
  isDoubtOpen: boolean;
  /**
   * The profile fields folded into the reconciliation: their context travels with it, and a run
   * that makes it records them as requested.
   */
  reconciledFields: BusinessPartnerPortalExtractionStepTwoDecisionField[];
  reasons: BusinessPartnerPortalExtractionStepTwoReason[];
}
