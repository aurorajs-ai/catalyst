import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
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
  BusinessPartnerPortalExtractionStepTwoConfidence,
  BusinessPartnerPortalExtractionStepTwoDictionaryField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';

const THRESHOLD_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD;

interface LowConfidenceField {
  dictionaryField: BusinessPartnerPortalExtractionStepTwoDictionaryField;
  confidence: number;
}

/**
 * Decides which fields step 2 reads and why. A field is requested when the effective profile
 * declares it, or when it is a dictionary field holding a value whose step 1 confidence is under
 * the threshold: the fixed header and line fields (from the `extractedData` confidences) and the
 * header custom fields (from `extractedData.extraFields`). A value outside the dictionary, such as
 * a tax amount, never counts. A null threshold turns the low-confidence trigger off and leaves the
 * profile one working; any other non-number, or a number outside 0..1, fails visibly. A field that
 * is in the profile keeps its profile row; a low-confidence one outside it carries its dictionary
 * context only. The header fixed fields that caused the doubt of a doubtful document
 * (`doubtCausingCodes`) are ALWAYS requested, even above the threshold or with the trigger off.
 * Pure: the caller decides whether the origin allows step 2 at all.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 */
export function businessPartnerPortalDecideExtractionStepTwo(input: {
  profile: readonly BusinessPartnerPortalEffectiveExtractionField[];
  dictionary: readonly BusinessPartnerPortalExtractionStepTwoDictionaryField[];
  extractedData: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  /** The raw key-value: null or undefined (no row value) turns the low-confidence trigger off. */
  confidenceThreshold: unknown;
  /** The codes of the header fixed fields behind a doubtful document; empty when it is not doubtful. */
  doubtCausingCodes?: readonly string[];
}): BusinessPartnerPortalExtractionStepTwoDecision {
  const threshold = parseThreshold(input.confidenceThreshold);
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

  if (threshold !== null && input.extractedData) {
    for (const { dictionaryField, confidence } of findLowConfidenceFields(
      input.extractedData,
      input.dictionary,
      threshold,
    )) {
      reasons.push({
        kind: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_REASON_KIND.LOW_CONFIDENCE,
        scope: dictionaryField.scope,
        origin: dictionaryField.origin,
        code: dictionaryField.code,
        confidence,
      });

      if (!requested.has(fieldKey(dictionaryField))) {
        requested.set(fieldKey(dictionaryField), {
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

function parseThreshold(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Key-value "${THRESHOLD_KEY}" must be a number between 0 and 1, or empty.`);
  }

  return value;
}

function findLowConfidenceFields(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot,
  dictionary: readonly BusinessPartnerPortalExtractionStepTwoDictionaryField[],
  threshold: number,
): LowConfidenceField[] {
  const dictionaryByKey = new Map(dictionary.map((field) => [fieldKey(field), field]));
  const lowest = new Map<string, LowConfidenceField>();

  const register = (
    scope: BusinessPartnerPortalExtractionFieldScopeEnum,
    origin: BusinessPartnerPortalExtractionFieldOriginEnum,
    code: string,
    confidence: number,
  ): void => {
    const dictionaryField = dictionaryByKey.get(fieldKey({ scope, origin, code }));
    if (!dictionaryField) {
      return;
    }

    const known = lowest.get(fieldKey(dictionaryField));
    if (!known || confidence < known.confidence) {
      lowest.set(fieldKey(dictionaryField), { dictionaryField, confidence });
    }
  };

  const registerFixed = (
    scope: BusinessPartnerPortalExtractionFieldScopeEnum,
    values: Record<string, unknown>,
    confidences: BusinessPartnerPortalExtractionStepTwoConfidence,
  ): void => {
    for (const [code, confidence] of Object.entries(confidences)) {
      if (isUnder(confidence, threshold) && hasValue(values[code])) {
        register(scope, BusinessPartnerPortalExtractionFieldOriginEnum.FIXED, code, confidence);
      }
    }
  };

  registerFixed(
    BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
    snapshot.header,
    snapshot.header.confidence,
  );

  for (const extraField of snapshot.extraFields ?? []) {
    if (isUnder(extraField.confidence, threshold) && hasValue(extraField.value)) {
      register(
        BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
        BusinessPartnerPortalExtractionFieldOriginEnum.CUSTOM,
        extraField.name,
        extraField.confidence,
      );
    }
  }

  for (const { position, confidence } of snapshot.positions) {
    registerFixed(BusinessPartnerPortalExtractionFieldScopeEnum.LINE, position, confidence);
  }

  return [...lowest.values()];
}

function fieldKey(field: {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
}): string {
  return `${field.scope}:${field.origin}:${field.code}`;
}

// A null confidence means the value was computed or set without reading: nothing to doubt.
function isUnder(confidence: number | null | undefined, threshold: number): confidence is number {
  return typeof confidence === 'number' && confidence < threshold;
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  return typeof value === 'string' ? value.trim().length > 0 : true;
}
