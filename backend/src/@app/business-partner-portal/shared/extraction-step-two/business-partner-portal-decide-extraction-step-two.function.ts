import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import type { BusinessPartnerPortalDoubtReviewDecision } from './business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND,
  type BusinessPartnerPortalExtractionStepTwoDecision,
  type BusinessPartnerPortalExtractionStepTwoDecisionField,
  type BusinessPartnerPortalExtractionStepTwoReason,
} from './business-partner-portal-extraction-step-two-decision.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAskedField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * Decides what step 2 reads and why. It asks the model only for what is new: a profile field is
 * requested unless a successful run already asked the same request (`extractedData.stepTwo.requested`,
 * see `businessPartnerPortalExtractionStepTwoRequestKey`), so a Reprocess of an unchanged profile
 * never calls the model. Step 2 is needed when there is a field to ask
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
  const alreadyAsked = new Set(
    (input.extractedData?.stepTwo?.requested ?? []).map(
      businessPartnerPortalExtractionStepTwoRequestKey,
    ),
  );

  for (const field of input.profile) {
    if (alreadyAsked.has(businessPartnerPortalExtractionStepTwoRequestKey(field))) {
      continue;
    }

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

/**
 * What makes two requests the same one: scope, origin, code, dictionary context, profile context and
 * admitted values (in their order): what the profile declares about the field. The custom field
 * definition (value type, choices) and the positions of the invoice are also told to the model but
 * are not part of the key, because the decision is taken before the definitions are read.
 */
export function businessPartnerPortalExtractionStepTwoRequestKey(
  field: BusinessPartnerPortalExtractionStepTwoAskedField,
): string {
  return JSON.stringify([
    field.scope,
    field.origin,
    field.code,
    field.dictionaryContext,
    field.profileContext,
    field.admittedValues,
  ]);
}

/** The part of a requested field that makes its request: what a run records as asked. */
export function businessPartnerPortalToAskedExtractionField(
  field: BusinessPartnerPortalExtractionStepTwoAskedField,
): BusinessPartnerPortalExtractionStepTwoAskedField {
  return {
    scope: field.scope,
    origin: field.origin,
    code: field.code,
    dictionaryContext: field.dictionaryContext,
    profileContext: field.profileContext,
    admittedValues: [...field.admittedValues],
  };
}

function doubtReviewOf(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
): BusinessPartnerPortalDoubtReviewDecision | null {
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
