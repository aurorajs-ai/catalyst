import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import type { BusinessPartnerPortalDoubtReviewRequest } from './business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND,
  type BusinessPartnerPortalExtractionStepTwoDecision,
  type BusinessPartnerPortalExtractionStepTwoDecisionField,
  type BusinessPartnerPortalExtractionStepTwoReason,
} from './business-partner-portal-extraction-step-two-decision.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * Decides what step 2 reads and why. Step 2 is needed when the effective profile declares fields
 * or when the invoice is doubtful and nobody resolved the doubt (`isDoubtResolved`): a doubtful
 * invoice always goes through step 2 and always ends in review. The doubt review is asked only
 * while `extractedData.doubt.review` is null, so the reconciliation runs once per invoice. There is
 * no confidence trigger: no confidence is stored.
 * Pure: the caller decides whether the origin allows step 2 at all.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-070
 */
export function businessPartnerPortalDecideExtractionStepTwo(input: {
  profile: readonly BusinessPartnerPortalEffectiveExtractionField[];
  extractedData: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  /** The linked document was classified `DOUBTFUL`. */
  isDoubtful: boolean;
  /** A person accepted the review of the doubt: the invoice is no longer doubtful. */
  isDoubtResolved: boolean;
}): BusinessPartnerPortalExtractionStepTwoDecision {
  const requestedFields: BusinessPartnerPortalExtractionStepTwoDecisionField[] = [];
  const reasons: BusinessPartnerPortalExtractionStepTwoReason[] = [];

  for (const field of input.profile) {
    requestedFields.push({
      scope: field.scope,
      origin: field.origin,
      code: field.code,
      dictionaryContext: field.dictionaryContext,
      profileContext: field.profileContext,
      admittedValues: [...field.admittedValues],
      choices: null,
      isRequired: field.isRequired,
    });
    reasons.push({
      kind: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.PROFILE_FIELD,
      scope: field.scope,
      origin: field.origin,
      code: field.code,
    });
  }

  const isDoubtUnresolved = input.isDoubtful && !input.isDoubtResolved;

  return {
    isNeeded: requestedFields.length > 0 || isDoubtUnresolved,
    requestedFields,
    reasons,
    isDoubtUnresolved,
    doubtReview: isDoubtUnresolved ? doubtReviewOf(input.extractedData) : null,
  };
}

function doubtReviewOf(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
): BusinessPartnerPortalDoubtReviewRequest | null {
  if (!snapshot || (snapshot.doubt?.review ?? null) !== null) {
    return null;
  }

  return {
    reasons: [...(snapshot.doubt?.reasons ?? [])],
    stepOneReading: {
      header: snapshot.header,
      positions: snapshot.positions.map(({ position }) => position),
      taxBreakdowns: snapshot.taxBreakdowns ?? [],
      extraFields: snapshot.extraFields ?? [],
    },
  };
}
