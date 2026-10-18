import type {
  BusinessPartnerPortalExtractionField,
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';

/** The part of a dictionary field a profile entry reports; it arrives eager-loaded with each row. */
export type BusinessPartnerPortalExtractionProfileField = Pick<
  BusinessPartnerPortalExtractionField,
  'scope' | 'origin' | 'code' | 'context'
>;

/** A configuration row of any of the three levels, with its dictionary field eager-loaded. */
export interface BusinessPartnerPortalExtractionProfileRow {
  extractionFieldId: string;
  extractionField: BusinessPartnerPortalExtractionProfileField;
  isRequired: boolean;
  context?: string | null;
  admittedValues?: string[] | null;
}

export interface BusinessPartnerPortalExtractionProfileLevels {
  globalRows: BusinessPartnerPortalExtractionProfileRow[];
  legalEntityRows: BusinessPartnerPortalExtractionProfileRow[];
  partnerRows: BusinessPartnerPortalExtractionProfileRow[];
}

export interface BusinessPartnerPortalEffectiveExtractionField {
  extractionFieldId: string;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  dictionaryContext: string | null;
  profileContext: string | null;
  isRequired: boolean;
  admittedValues: string[];
}

function compareEntries(
  left: BusinessPartnerPortalEffectiveExtractionField,
  right: BusinessPartnerPortalEffectiveExtractionField,
): number {
  return (
    left.scope.localeCompare(right.scope) ||
    left.code.localeCompare(right.code) ||
    left.origin.localeCompare(right.origin)
  );
}

/**
 * Computes the effective extraction profile: per dictionary field, the most concrete row wins
 * ENTIRELY (supplier, else legal entity, else global). `isRequired`, the profile context and the
 * admitted values all come from that one row, so a winning row with an empty context or empty
 * values does not borrow from a less concrete level, and contexts are never concatenated. The
 * dictionary context is reported apart. Pure: no I/O, no input mutation.
 *
 * Entries are ordered by scope, code, origin: the same code can exist under FIXED and CUSTOM.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 */
export function mergeExtractionProfile({
  globalRows,
  legalEntityRows,
  partnerRows,
}: BusinessPartnerPortalExtractionProfileLevels): BusinessPartnerPortalEffectiveExtractionField[] {
  const winners = new Map<string, BusinessPartnerPortalExtractionProfileRow>();

  // Least concrete first: each later level overwrites the earlier winner of the same field.
  for (const rows of [globalRows, legalEntityRows, partnerRows]) {
    for (const configurationRow of rows) {
      winners.set(configurationRow.extractionFieldId, configurationRow);
    }
  }

  const entries = [...winners.values()].map(
    ({
      extractionFieldId,
      extractionField,
      isRequired,
      context,
      admittedValues,
    }): BusinessPartnerPortalEffectiveExtractionField => ({
      extractionFieldId,
      scope: extractionField.scope,
      origin: extractionField.origin,
      code: extractionField.code,
      dictionaryContext: extractionField.context ?? null,
      profileContext: context ?? null,
      isRequired,
      admittedValues: [...(admittedValues ?? [])],
    }),
  );

  return entries.sort(compareEntries);
}
