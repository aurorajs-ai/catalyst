import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import type { BusinessPartnerPortalExtractionProfileField } from '../services/business-partner-portal-extraction-profile.merge.js';

/** The part of a dictionary row step 2 reads: it identifies a field and carries its context. */
export type BusinessPartnerPortalExtractionStepTwoDictionaryField =
  BusinessPartnerPortalExtractionProfileField;

export type BusinessPartnerPortalExtractionStepTwoConfidence = Record<string, number | null>;

export interface BusinessPartnerPortalExtractionStepTwoSnapshotHeader extends Record<
  string,
  unknown
> {
  confidence: BusinessPartnerPortalExtractionStepTwoConfidence;
}

export interface BusinessPartnerPortalExtractionStepTwoSnapshotPosition {
  position: Record<string, unknown>;
  confidence: BusinessPartnerPortalExtractionStepTwoConfidence;
}

/**
 * The part of the `extractedData` snapshot the pure step 2 functions read, loose on purpose so the
 * real snapshot (`BusinessPartnerPortalPurchaseInvoiceExtractedData`) is assignable to it. A
 * snapshot written before `extraFields` existed has none.
 */
export interface BusinessPartnerPortalExtractionStepTwoSnapshot {
  header: BusinessPartnerPortalExtractionStepTwoSnapshotHeader;
  positions: BusinessPartnerPortalExtractionStepTwoSnapshotPosition[];
  extraFields?: BusinessPartnerPortalInvoiceOcrExtraField[];
}

/**
 * How an answer is read and compared. `UNSUPPORTED` (an unknown type) is never written. `ENCRYPTED`
 * is never written either, and in addition no plaintext of it reaches the trace.
 */
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE = {
  TEXT: 'TEXT',
  NUMBER: 'NUMBER',
  DATE: 'DATE',
  BOOLEAN: 'BOOLEAN',
  SELECT: 'SELECT',
  MULTISELECT: 'MULTISELECT',
  ENCRYPTED: 'ENCRYPTED',
  UNSUPPORTED: 'UNSUPPORTED',
} as const;

export type BusinessPartnerPortalExtractionStepTwoValueType =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE];

/** An ACTIVE option of a SELECT or MULTISELECT definition: the id the value store keeps, and its code. */
export interface BusinessPartnerPortalExtractionStepTwoOption {
  id: string;
  code: string;
}

/** What a fixed TEXT column accepts. `normalize` returns null for an answer the column must not receive. */
export interface BusinessPartnerPortalExtractionStepTwoTextConstraint {
  maxLength: number;
  normalize?: (text: string) => string | null;
}

/**
 * What the reconciliation needs of a field definition. Options only matter to SELECT and
 * MULTISELECT; the text constraint only to a fixed TEXT column.
 */
export interface BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition {
  type: BusinessPartnerPortalExtractionStepTwoValueType;
  options: BusinessPartnerPortalExtractionStepTwoOption[];
  textConstraint?: BusinessPartnerPortalExtractionStepTwoTextConstraint;
}

/** The values of one place of the invoice: the fixed columns and the custom values, by code. */
export interface BusinessPartnerPortalExtractionStepTwoValues {
  fixed: Record<string, unknown>;
  custom: Record<string, unknown>;
}

export interface BusinessPartnerPortalExtractionStepTwoCurrentPosition extends BusinessPartnerPortalExtractionStepTwoValues {
  id: string;
  positionNumber: number;
}

/** What the invoice holds NOW (columns and custom values as stored), read by the caller. */
export interface BusinessPartnerPortalExtractionStepTwoCurrentValues {
  header: BusinessPartnerPortalExtractionStepTwoValues;
  positions: BusinessPartnerPortalExtractionStepTwoCurrentPosition[];
}
