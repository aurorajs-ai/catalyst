import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND,
  type BusinessPartnerPortalExtractionStepTwoDecision,
  type BusinessPartnerPortalExtractionStepTwoDecisionField,
  type BusinessPartnerPortalExtractionStepTwoReason,
} from './business-partner-portal-extraction-step-two-decision.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoDictionaryField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * Decides which fields step 2 reads and why. A field is requested when the effective profile
 * declares it, or when it is one of the header fixed fields that caused the doubt of a doubtful
 * document (`doubtCausingCodes`). There is no confidence trigger: no confidence is stored.
 * Pure: the caller decides whether the origin allows step 2 at all.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 */
export function businessPartnerPortalDecideExtractionStepTwo(input: {
  profile: readonly BusinessPartnerPortalEffectiveExtractionField[];
  dictionary: readonly BusinessPartnerPortalExtractionStepTwoDictionaryField[];
  extractedData: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  /** The codes of the header fixed fields behind a doubtful document; empty when it is not doubtful. */
  doubtCausingCodes?: readonly string[];
}): BusinessPartnerPortalExtractionStepTwoDecision {
  const requested = new Map<string, BusinessPartnerPortalExtractionStepTwoDecisionField>();
  const reasons: BusinessPartnerPortalExtractionStepTwoReason[] = [];

  for (const field of input.profile) {
    requested.set(fieldKey(field), {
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

  for (const code of input.doubtCausingCodes ?? []) {
    const doubtKey = fieldKey({
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      origin: BusinessPartnerPortalExtractionFieldOriginEnum.FIXED,
      code,
    });
    const dictionaryField = input.dictionary.find((field) => fieldKey(field) === doubtKey);

    // A key field the dictionary does not declare cannot be asked. The fixed header fields are
    // seeded in the dictionary, so this does not happen in practice; when step 2 runs, a causing
    // field without an entry keeps the doubt (see is-doubt-unresolved).
    if (!dictionaryField) {
      continue;
    }

    reasons.push({
      kind: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.DOUBT_CAUSE,
      scope: dictionaryField.scope,
      origin: dictionaryField.origin,
      code: dictionaryField.code,
    });

    if (!requested.has(doubtKey)) {
      requested.set(doubtKey, {
        scope: dictionaryField.scope,
        origin: dictionaryField.origin,
        code: dictionaryField.code,
        dictionaryContext: dictionaryField.context ?? null,
        profileContext: null,
        admittedValues: [],
        choices: null,
        isRequired: false,
      });
    }
  }

  const requestedFields = [...requested.values()];

  return { isNeeded: requestedFields.length > 0, requestedFields, reasons };
}

function fieldKey(field: {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}): string {
  return `${field.scope}:${field.origin}:${field.code}`;
}
