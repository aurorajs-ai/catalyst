import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalEffectiveExtractionField } from '../services/business-partner-portal-extraction-profile.merge.js';
import { businessPartnerPortalIsEmptyExtractionValue } from './business-partner-portal-extraction-step-two-field-values.function.js';
import type {
  BusinessPartnerPortalExtractionStepTwoCurrentValues,
  BusinessPartnerPortalExtractionStepTwoValues,
} from './business-partner-portal-extraction-step-two-values.types.js';

/** A required field without a value: the data of one entry of the `REQUIRED_EXTRACTION_FIELDS_MISSING` trace. */
export interface BusinessPartnerPortalMissingRequiredExtractionField {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  /** The positions without the value, ascending; null for a header field. */
  positionNumbers: number[] | null;
}

/**
 * Lists the fields the effective profile requires that the invoice does not hold. A header field is
 * missing when its value is empty (null, a blank text or an empty list); a LINE field is missing
 * when any stored position lacks it, and the entry names those positions. Fixed fields are read
 * from the columns and custom fields from the custom values. Optional fields are ignored, and an
 * invoice with no position cannot lack a line value. Pure: the caller decides what a non-empty
 * result does.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-047
 */
export function businessPartnerPortalCheckRequiredExtractionFields(input: {
  profile: readonly BusinessPartnerPortalEffectiveExtractionField[];
  current: BusinessPartnerPortalExtractionStepTwoCurrentValues;
}): BusinessPartnerPortalMissingRequiredExtractionField[] {
  const missing: BusinessPartnerPortalMissingRequiredExtractionField[] = [];

  for (const field of input.profile) {
    if (!field.isRequired) {
      continue;
    }

    if (field.scope === BusinessPartnerPortalExtractionFieldScopeEnum.HEADER) {
      if (isMissing(input.current.header, field)) {
        missing.push({
          scope: field.scope,
          origin: field.origin,
          code: field.code,
          positionNumbers: null,
        });
      }
      continue;
    }

    const positionNumbers = input.current.positions
      .filter((position) => isMissing(position, field))
      .map((position) => position.positionNumber)
      .sort((left, right) => left - right);

    if (positionNumbers.length > 0) {
      missing.push({
        scope: field.scope,
        origin: field.origin,
        code: field.code,
        positionNumbers,
      });
    }
  }

  return missing;
}

function isMissing(
  values: BusinessPartnerPortalExtractionStepTwoValues,
  field: BusinessPartnerPortalEffectiveExtractionField,
): boolean {
  const source =
    field.origin === BusinessPartnerPortalExtractionFieldOriginEnum.FIXED
      ? values.fixed
      : values.custom;

  return businessPartnerPortalIsEmptyExtractionValue(source[field.code]);
}
