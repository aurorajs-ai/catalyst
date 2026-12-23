import type { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import type { BusinessPartnerPortalInvoiceOcrReading } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import type {
  BusinessPartnerPortalDoubtReview,
  BusinessPartnerPortalDoubtReviewRequest,
} from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoValueType } from './business-partner-portal-extraction-step-two-values.types.js';

/** The original document the model reads, as stored. */
export interface BusinessPartnerPortalExtractionStepTwoDocument {
  content: Buffer;
  /** Decides how an adapter hands the document to its provider (a PDF or an image). */
  mediaType: string;
  /** Id of the supplier document, so a test case can read the same document again. */
  reference: string;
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

/**
 * A stored line, so the model can answer a LINE field per `positionNumber`. `unitPrice` is before
 * the line discount and `positionTotal` after it (BR-BPP-SUPPLIER-DOCUMENT-041); both discount
 * figures are 0 on a line without discount.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-083
 */
export interface BusinessPartnerPortalExtractionStepTwoPosition {
  positionNumber: number;
  description: string;
  quantity: number;
  unitPrice: number;
  positionTotal: number;
  discountAmount: number;
  /** The percentage the document prints for the line discount; 0 when it prints none. */
  discountPercent: number;
  /** The tax percentage the position carries now; null when it carries none. */
  taxRate: number | null;
}

export interface BusinessPartnerPortalExtractionStepTwoRequest {
  document: BusinessPartnerPortalExtractionStepTwoDocument;
  requestedFields: BusinessPartnerPortalExtractionStepTwoRequestedField[];
  positions: BusinessPartnerPortalExtractionStepTwoPosition[];
  /** Set when the invoice is doubtful and its doubt was not reviewed yet; the same call reads the fields. */
  doubtReview: BusinessPartnerPortalDoubtReviewRequest | null;
  /**
   * The tax id of our company, from the legal entity MASTER data (never the OCR-read value of the
   * header). The model must treat it as the customer, never the supplier. Null without a legal entity.
   */
  legalEntityTin: string | null;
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

/** What the model answered. A requested field the answer omits is not a failure: it was not found. */
export interface BusinessPartnerPortalExtractionStepTwoAnswer {
  header: BusinessPartnerPortalExtractionStepTwoAnswerField[];
  lines: BusinessPartnerPortalExtractionStepTwoAnswerLine[];
  /** Null or absent when no doubt review was asked. */
  review?: BusinessPartnerPortalExtractionStepTwoReviewAnswer | null;
}

/** The values of one tax breakdown row, by its 1-based number in the order the model was given. */
export interface BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown {
  breakdownNumber: number;
  /** `percentage`, `base` or `amount`, as text. */
  fields: BusinessPartnerPortalExtractionStepTwoAnswerField[];
}

/**
 * The corrected values of the doubt review: the header and line ones have the shape of the answer
 * to the profile fields, the tax breakdown ones are listed by row. Only rows and lines that exist
 * receive a value.
 */
export interface BusinessPartnerPortalExtractionStepTwoReviewFields extends BusinessPartnerPortalExtractionStepTwoAnswer {
  taxBreakdowns: BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown[];
}

/**
 * What the model answered to the doubt review: the corrected values, and what it did and
 * concluded.
 */
export interface BusinessPartnerPortalExtractionStepTwoReviewAnswer extends BusinessPartnerPortalDoubtReview {
  fields: BusinessPartnerPortalExtractionStepTwoReviewFields;
}

/** Which agent version answered, in which run (BR-BPP-PURCHASE-INVOICE-HEADER-069). */
export type BusinessPartnerPortalExtractionStepTwoReading = BusinessPartnerPortalInvoiceOcrReading;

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
      /** Absent when the model was not called (nothing to read). */
      reading?: BusinessPartnerPortalExtractionStepTwoReading;
    }
  | { status: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING; ref: string };
