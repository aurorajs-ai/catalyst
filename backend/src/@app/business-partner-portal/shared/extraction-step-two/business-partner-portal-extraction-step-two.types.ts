import type { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionDoubtReason } from '../purchase-invoice-extraction/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoValueType } from './business-partner-portal-extraction-step-two-values.types.js';

/** The original document the model reads, as stored. */
export interface BusinessPartnerPortalExtractionStepTwoDocument {
  content: Buffer;
  /** Decides how an adapter hands the document to its provider (a PDF or an image). */
  mediaType: string;
}

/**
 * The options a SELECT or MULTISELECT custom field accepts: the codes of the definition's ACTIVE
 * options. The model answers with these codes, never with the option ids the value store keeps.
 */
export interface BusinessPartnerPortalExtractionStepTwoChoices {
  isMultiple: boolean;
  codes: string[];
}

/**
 * One field step 2 must look for, with everything that tells the model where and how it is
 * printed. A field requested only because its step 1 confidence was low has no profile context and
 * no admitted values.
 */
export interface BusinessPartnerPortalExtractionStepTwoRequestedField {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  code: string;
  dictionaryContext: string | null;
  profileContext: string | null;
  /** Guidance for the model only: an answer outside the list is not rejected. */
  admittedValues: string[];
  /** Set only for a SELECT or MULTISELECT custom field; null for every other field. */
  choices: BusinessPartnerPortalExtractionStepTwoChoices | null;
  /**
   * Tells the model the format of its answer: the converter that stores it accepts one format per
   * type, whatever format the document prints.
   */
  valueType: BusinessPartnerPortalExtractionStepTwoValueType;
}

/** A stored line, so the model can answer a LINE field per `positionNumber`. */
export interface BusinessPartnerPortalExtractionStepTwoPosition {
  positionNumber: number;
  description: string;
  quantity: number;
  unitPrice: number;
  positionTotal: number;
}

/** What step 1 read, from the `extractedData` snapshot, so the reconciliation works for any invoice. */
export interface BusinessPartnerPortalExtractionStepTwoStepOneReading {
  header: Record<string, unknown>;
  /** Each stored line with the taxes step 1 read for it. */
  positions: { position: Record<string, unknown>; taxes?: Record<string, unknown>[] }[];
  taxBreakdowns: Record<string, unknown>[];
}

/** The context a reconciled header field has in the supplier profile, when the profile declares it. */
export interface BusinessPartnerPortalExtractionStepTwoReconciliationFieldContext {
  code: string;
  dictionaryContext: string | null;
  profileContext: string | null;
  admittedValues: string[];
}

/** Asked only while the doubt of the invoice is open and no successful run made it. */
export interface BusinessPartnerPortalExtractionStepTwoReconciliationRequest {
  stepOneReading: BusinessPartnerPortalExtractionStepTwoStepOneReading;
  doubtReasons: BusinessPartnerPortalExtractionDoubtReason[];
  fieldContexts: BusinessPartnerPortalExtractionStepTwoReconciliationFieldContext[];
}

export interface BusinessPartnerPortalExtractionStepTwoRequest {
  document: BusinessPartnerPortalExtractionStepTwoDocument;
  requestedFields: BusinessPartnerPortalExtractionStepTwoRequestedField[];
  positions: BusinessPartnerPortalExtractionStepTwoPosition[];
  /** Null when the reconciliation is not requested: the answer then carries none. */
  reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliationRequest | null;
}

/**
 * `value` is the text the model read, or a list of texts for a MULTISELECT field; null when the
 * document does not show the field.
 */
export interface BusinessPartnerPortalExtractionStepTwoAnswerField {
  code: string;
  value: string | string[] | null;
}

export interface BusinessPartnerPortalExtractionStepTwoAnswerLine {
  positionNumber: number;
  fields: BusinessPartnerPortalExtractionStepTwoAnswerField[];
}

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_KIND = {
  CONFIRM: 'confirm',
  CORRECT: 'correct',
  DISCARD: 'discard',
  RECLASSIFY: 'reclassify',
} as const;

export type BusinessPartnerPortalExtractionStepTwoActionKind =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_KIND)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_KIND];

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OPERATOR = {
  ADD: 'add',
  SUBTRACT: 'subtract',
  NONE: 'none',
} as const;

export type BusinessPartnerPortalExtractionStepTwoOperator =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OPERATOR)[keyof typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OPERATOR];

/** The arithmetic behind an amount: the code checks it before any figure changes. */
export interface BusinessPartnerPortalExtractionStepTwoOperation {
  operands: number[];
  operator: BusinessPartnerPortalExtractionStepTwoOperator;
  result: number;
}

/** A value of a reconciled field as the model answers it: a text, a number, or nothing. */
export type BusinessPartnerPortalExtractionStepTwoReconciledValue = string | number | null;

/**
 * One step the model took to reconcile the figures. `evidence` quotes fragments of the document for
 * the reviewer: the code never checks them against the document text.
 */
export interface BusinessPartnerPortalExtractionStepTwoReconciliationAction {
  field: string;
  kind: BusinessPartnerPortalExtractionStepTwoActionKind;
  from: BusinessPartnerPortalExtractionStepTwoReconciledValue;
  to: BusinessPartnerPortalExtractionStepTwoReconciledValue;
  operation: BusinessPartnerPortalExtractionStepTwoOperation | null;
  evidence: string[];
  explanation: string;
}

export interface BusinessPartnerPortalExtractionStepTwoReconciliationAnswer {
  actions: BusinessPartnerPortalExtractionStepTwoReconciliationAction[];
  reconciled: boolean;
  humanReviewReason: string | null;
  /** The reconciled values by field code; kept in the trace, never applied by themselves. */
  values: Record<string, BusinessPartnerPortalExtractionStepTwoReconciledValue>;
}

/**
 * What the model answered. A requested field the answer omits is not a failure: it was not found.
 * `reconciliation` is null when it was not requested, or when the adapter has none.
 */
export interface BusinessPartnerPortalExtractionStepTwoAnswer {
  header: BusinessPartnerPortalExtractionStepTwoAnswerField[];
  lines: BusinessPartnerPortalExtractionStepTwoAnswerLine[];
  reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliationAnswer | null;
}

/** The model and the prompt version of a call, traced with every run. */
export interface BusinessPartnerPortalExtractionStepTwoReader {
  model: string;
  promptVersion: string;
}

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS = {
  COMPLETED: 'completed',
  PENDING: 'pending',
} as const;

/**
 * Either the answer, or an opaque reference to collect it later (a provider batch). The reference
 * is the only thing a pending job keeps between passes.
 */
export type BusinessPartnerPortalExtractionStepTwoResult =
  | {
      status: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED;
      answer: BusinessPartnerPortalExtractionStepTwoAnswer;
      reader: BusinessPartnerPortalExtractionStepTwoReader;
    }
  | { status: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING; ref: string };
