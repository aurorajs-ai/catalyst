import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import type { BusinessPartnerPortalExtractionReading } from '../purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { BusinessPartnerPortalExtractionProfileField } from '../services/business-partner-portal-extraction-profile.merge.js';
import type { BusinessPartnerPortalExtractedDoubt } from './business-partner-portal-extraction-doubt.types.js';

/** The part of a dictionary row step 2 reads: it identifies a field and carries its context. */
export type BusinessPartnerPortalExtractionStepTwoDictionaryField =
  BusinessPartnerPortalExtractionProfileField;

export type BusinessPartnerPortalExtractionStepTwoSnapshotHeader = Record<string, unknown>;

export interface BusinessPartnerPortalExtractionStepTwoSnapshotPosition {
  position: Record<string, unknown>;
  /** The line taxes (percentage and amount) step 1 wrote; absent in an older snapshot. */
  taxes?: { percentage?: number | null; amount?: number | null }[];
}

/**
 * One profile field a successful step 2 run asked the model, with everything that makes the
 * request the same or another one: a field whose context or admitted values changed is asked again.
 */
export interface BusinessPartnerPortalExtractionStepTwoAskedField {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  dictionaryContext: string | null;
  profileContext: string | null;
  admittedValues: string[];
}

/** What step 2 keeps in the snapshot between runs: the requests it already made. */
export interface BusinessPartnerPortalExtractionStepTwoRecordedRuns {
  requested: BusinessPartnerPortalExtractionStepTwoAskedField[];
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
  taxBreakdowns?: Record<string, unknown>[];
  /** Why the invoice is doubtful and the step 2 review of it; absent in an older snapshot. */
  doubt?: BusinessPartnerPortalExtractedDoubt;
  readings?: BusinessPartnerPortalExtractionReading[];
  /** The requests the successful step 2 runs made; absent before any run. Written only by the pipeline. */
  stepTwo?: BusinessPartnerPortalExtractionStepTwoRecordedRuns;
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

/**
 * A stored tax breakdown row. `breakdownNumber` is its 1-based place in the order the rows were
 * stored, which is the order of `extractedData.taxBreakdowns` and the one the model is told.
 */
export interface BusinessPartnerPortalExtractionStepTwoCurrentTaxBreakdown {
  id: string;
  breakdownNumber: number;
  /** `percentage`, `base` and `amount` as stored (a decimal is a text). */
  fixed: Record<string, unknown>;
}

/** What the invoice holds NOW (columns and custom values as stored), read by the caller. */
export interface BusinessPartnerPortalExtractionStepTwoCurrentValues {
  header: BusinessPartnerPortalExtractionStepTwoValues;
  positions: BusinessPartnerPortalExtractionStepTwoCurrentPosition[];
  taxBreakdowns: BusinessPartnerPortalExtractionStepTwoCurrentTaxBreakdown[];
}
