import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS } from './business-partner-portal-extraction-step-two-reconciled-fields.constant.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND,
  type BusinessPartnerPortalExtractionStepTwoDecision,
  type BusinessPartnerPortalExtractionStepTwoDecisionField,
  type BusinessPartnerPortalExtractionStepTwoReason,
} from './business-partner-portal-extraction-step-two-decision.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

const RECONCILED_CODES: readonly string[] =
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS;

/**
 * Decides what step 2 does for an invoice that returns to the flow. It asks the model only for what
 * is new: the profile fields no successful run requested yet (`extractedData.stepTwo.readFields`),
 * and the reconciliation while the doubt is open and no successful run made it. Step 2 is needed
 * when there is a field to read or the doubt is open, so an open doubt always goes through
 * `EXTENDING` and ends in review even with nothing to ask.
 *
 * While the reconciliation is requested, a profile field it already reads (the seven reconciled
 * header fixed fields) is not requested as a profile field: its context travels with the
 * reconciliation (`reconciledFields`) and the run records it as requested. Pure: the caller decides
 * whether the origin allows step 2 at all and whether the doubt is open.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 */
export function businessPartnerPortalDecideExtractionStepTwo(input: {
  profile: readonly BusinessPartnerPortalEffectiveExtractionField[];
  extractedData: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  /** The document is doubtful and `doubtAcceptedAt` is null. */
  isDoubtOpen: boolean;
}): BusinessPartnerPortalExtractionStepTwoDecision {
  const record = input.extractedData?.stepTwo;
  const alreadyRequested = new Set((record?.readFields ?? []).map(fieldKey));
  const isReconciliationRequested = input.isDoubtOpen && record?.isReconciled !== true;

  const requestedFields: BusinessPartnerPortalExtractionStepTwoDecisionField[] = [];
  const reconciledFields: BusinessPartnerPortalExtractionStepTwoDecisionField[] = [];
  const reasons: BusinessPartnerPortalExtractionStepTwoReason[] = [];

  for (const field of input.profile) {
    if (alreadyRequested.has(fieldKey(field))) {
      continue;
    }

    const decisionField: BusinessPartnerPortalExtractionStepTwoDecisionField = {
      scope: field.scope,
      origin: field.origin,
      code: field.code,
      dictionaryContext: field.dictionaryContext,
      profileContext: field.profileContext,
      admittedValues: [...field.admittedValues],
      choices: null,
      isRequired: field.isRequired,
    };

    if (isReconciliationRequested && isReconciledField(field)) {
      reconciledFields.push(decisionField);
      continue;
    }

    requestedFields.push(decisionField);
    reasons.push({
      kind: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.PROFILE_FIELD,
      scope: field.scope,
      origin: field.origin,
      code: field.code,
    });
  }

  if (input.isDoubtOpen) {
    reasons.push({ kind: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.DOUBTFUL });
  }

  return {
    isNeeded: requestedFields.length > 0 || input.isDoubtOpen,
    requestedFields,
    isReconciliationRequested,
    isDoubtOpen: input.isDoubtOpen,
    reconciledFields,
    reasons,
  };
}

function isReconciledField(field: BusinessPartnerPortalEffectiveExtractionField): boolean {
  return (
    field.scope === BusinessPartnerPortalExtractionFieldScopeEnum.HEADER &&
    field.origin === BusinessPartnerPortalExtractionFieldOriginEnum.FIXED &&
    RECONCILED_CODES.includes(field.code)
  );
}

function fieldKey(field: {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}): string {
  return `${field.scope}:${field.origin}:${field.code}`;
}
