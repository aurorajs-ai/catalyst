import type Anthropic from '@anthropic-ai/sdk';
import {
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoPosition,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from '@app/business-partner-portal/shared/index.js';

import {
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROFILE_ANSWER_JSON_SCHEMA,
} from '../types/index.js';
import { businessPartnerPortalAnthropicBuildDocumentBlock } from './business-partner-portal-anthropic-build-document-block.function.js';

/**
 * Identifies the prompt and the schema of step 2. Every reading records it, so a change of either
 * one MUST bump it (BR-BPP-PURCHASE-INVOICE-HEADER-069). The operation contract the prompt teaches
 * (a numeric value is backed by an action whose result is that value) is
 * BR-BPP-PURCHASE-INVOICE-HEADER-081. The review answers each reason of the doubt and may propose
 * line tax corrections; the code decides whether to apply them (BR-BPP-PURCHASE-INVOICE-HEADER-080).
 * The position list states the line discount (BR-BPP-PURCHASE-INVOICE-HEADER-083).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-083
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-SUPPLIER-DOCUMENT-031
 */
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROMPT_VERSION = 'step-two-v8';

const VALUE_TYPE_LABEL: Record<BusinessPartnerPortalExtractionStepTwoValueType, string> = {
  TEXT: 'text',
  ENCRYPTED: 'text',
  UNSUPPORTED: 'text',
  NUMBER: 'number',
  DATE: 'date',
  BOOLEAN: 'boolean',
  SELECT: 'option code',
  MULTISELECT: 'option code',
};

// The converter that stores an answer accepts one format per type: a regional one ("109,67",
// "31/10/2026") would be discarded as not found, so the model is told the accepted format.
const ANSWER_FORMAT: Partial<Record<BusinessPartnerPortalExtractionStepTwoValueType, string>> = {
  NUMBER: 'a number with a dot as decimal separator and no thousands separator, such as 1234.56',
  DATE: 'a date as YYYY-MM-DD',
  BOOLEAN: 'true or false',
};

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Look for exactly the fields you are asked for, using the context given for each one.',
  'Copy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.',
  'Never invent a value: use null for a field the document does not show.',
  'A field marked HEADER is answered once. A field marked LINE is answered for every listed position, matched by its positionNumber.',
  'For a listed position, unit price x quantity - line discount = total, so a discounted line is not an error to correct.',
  'When admitted values are listed, prefer one of them, but answer what is printed if none matches.',
  'When option codes are listed for a field, answer only with those codes, exactly as written: one code, or a list of codes when a list is asked for. Use null when none applies.',
].join('\n');

// Added only when the request asks for a doubt review, so the other calls keep their cached prefix.
const DOUBT_REVIEW_PROMPT = [
  'The code found that the first reading of this invoice does not reconcile, or the first model asked for review. A doubt review is asked: validate every value of the first reading against the document, then make the figures reconcile so that the tax base plus the tax amount equal the total.',
  'Hard rules for the review:',
  '- Never invent a figure. Every amount you use must be printed on the document or be in the first reading. You may sum or subtract printed figures, discard a printed figure that does not belong to this invoice, or move it to another field.',
  '- Every action quotes in evidence the exact fragments of the document that justify it, one fragment per item, never joined with separators or ellipses, and explains it in one sentence.',
  '- Record a confirm action for each key field (supplierInvoiceNumber, invoiceDate, totalAmount) you verified without change.',
  '- Each action declares its operation: add or subtract over the figures it used with their result, or none with the figure copied as printed as its single operand and the same figure as its result. The code checks the arithmetic.',
  '- The code applies a numeric value only when an action backs it: for every numeric value you set in review.fields (a header, line or tax breakdown amount), one action names that field and the result of its operation is exactly that value. A confirm action has no arithmetic to show: none carries the figure copied as printed as its single operand. A numeric value no operation backs is discarded and the invoice goes to a person.',
  '- review.fields holds only the values that change, for header fields, for the listed positions and for the tax breakdown rows of the first reading. Never add or remove a position, and never add a row; a row of the first reading that is not a tax is listed in removedTaxBreakdowns, never removed any other way. An empty text in review.fields means the value was not found and changes nothing: leave out the entry instead of sending it.',
  '- A tax breakdown row is numbered from 1 in the order of taxBreakdowns in the first reading; set its percentage, base or amount in review.fields.taxBreakdowns and name it in the field of the action as taxBreakdowns[N].base, taxBreakdowns[N].amount or taxBreakdowns[N].percentage (N is the row number).',
  '- Name a line field of the action as lines[N].positionTotal (the code of the field after the dot), N being the positionNumber of the listed position; a header field is named by its code alone.',
  '- A commission or discount with its own tax counts only its net amount in the tax base; its tax reduces the tax amount.',
  '- The total equals what the invoice charges even when the document says it was already collected or paid.',
  '- A printed box labelled "Total" may show the amount before a discount or the sum of the bases: derive the meaning, not the label.',
  '- reasonAnswers has one entry per reason of the doubt, by its position in the list given (from 0): answered true only when the document settles that reason, quoting in explanation the literal fragments that settle it; answered false when it does not. Never answer a reason you cannot settle from the document.',
  '- lineTaxCorrections lists a line whose tax percentage is wrong, by its nature of the charge (a penalty, a cancellation charge, a no-show or a tourist tax is not accommodation) and by the printed tax summary. Propose one only when catalog percentages are given: to is one of them, or null when the line carries no tax; evidence is one text with the literal fragments that justify it, separated by " | ". Never invent a percentage and never propose one that is not in the catalog; without catalog percentages leave lineTaxCorrections empty. The code validates the whole set against the printed summary and applies all of it or none.',
  '- removedTaxBreakdowns lists a row of taxBreakdowns in the first reading that is not a tax, for example a printed line that only repeats discounts or amounts already inside the base of other rows. List it by its row number with evidence, the literal printed fragments that show it, instead of correcting its values to zero. Never list a row that is a real tax. The code validates the whole set against the header totals (the remaining bases add up to the subtotal and subtotal plus the remaining amounts equals the total) and applies all of it or none.',
  '- If the figures cannot reconcile with printed figures and a documented reason, set reconciled to false and explain in humanReviewReason what is missing. Never force the result.',
].join('\n');

/**
 * One request shape for both modes: the direct call and the single request of a batch. The tax id
 * of our company goes in the user text, not in the system prompt, which is the cacheable prefix.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-031
 */
export function businessPartnerPortalAnthropicBuildStepTwoRequest(
  request: BusinessPartnerPortalExtractionStepTwoRequest,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    // The measured review ran with this budget; the profile-only call keeps its smaller one.
    max_tokens: request.doubtReview ? 32000 : 16000,
    system: request.doubtReview ? `${SYSTEM_PROMPT}\n${DOUBT_REVIEW_PROMPT}` : SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          businessPartnerPortalAnthropicBuildDocumentBlock(
            request.document.content,
            request.document.mediaType,
            (message) => new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(message),
          ),
          { type: 'text', text: userText(request) },
        ],
      },
    ],
    // Thinking is left at the model default: Claude Sonnet 5.5 rejects `{ type: 'disabled' }`.
    output_config: {
      format: {
        type: 'json_schema',
        schema: request.doubtReview
          ? BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA
          : BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROFILE_ANSWER_JSON_SCHEMA,
      },
      // `high` is the value the doubt review was measured with; the profile-only call stays at `low`.
      effort: request.doubtReview ? 'high' : 'low',
    },
  };
}

function userText({
  requestedFields,
  positions,
  doubtReview,
  legalEntityTin,
}: BusinessPartnerPortalExtractionStepTwoRequest): string {
  return [
    'Read the attached invoice and answer the fields below.',
    '',
    'Requested fields:',
    ...(requestedFields.length === 0 ? ['- none'] : requestedFields.flatMap(fieldLines)),
    ...(legalEntityTin
      ? [
          '',
          `The tax id of our company is ${legalEntityTin}: it is the customer, never the supplier.`,
        ]
      : []),
    '',
    'Positions already stored for this invoice (use positionNumber to answer the LINE fields):',
    ...(positions.length === 0 ? ['- none'] : positions.map(positionLine)),
    ...(doubtReview
      ? [
          '',
          'Doubt review:',
          `Reasons the invoice is doubtful: ${JSON.stringify(doubtReview.reasons)}`,
          `First reading: ${JSON.stringify(doubtReview.stepOneReading)}`,
          `Printed tax summary: ${JSON.stringify(doubtReview.printedTaxSummary)}`,
          doubtReview.catalogTaxPercentages?.length
            ? `Tax percentages of the supplier country, the only ones a line tax correction may use: ${doubtReview.catalogTaxPercentages.join(', ')}`
            : 'The invoice has no supplier, or its country has no purchase taxes: no catalog percentages are given, so propose no line tax correction.',
        ]
      : []),
  ].join('\n');
}

function fieldLines(field: BusinessPartnerPortalExtractionStepTwoRequestedField): string[] {
  const lines = [`- ${field.scope} ${field.code} (${VALUE_TYPE_LABEL[field.valueType]})`];

  const answerFormat = ANSWER_FORMAT[field.valueType];
  if (answerFormat) {
    lines.push(`  Answer format: ${answerFormat}`);
  }
  if (field.dictionaryContext) {
    lines.push(`  Dictionary context: ${field.dictionaryContext}`);
  }
  if (field.profileContext) {
    lines.push(`  Profile context: ${field.profileContext}`);
  }
  if (field.admittedValues.length > 0) {
    lines.push(`  Admitted values: ${field.admittedValues.join(', ')}`);
  }
  if (field.choices) {
    const instruction = field.choices.isMultiple
      ? 'Answer with a list of the option codes that apply, using only these codes'
      : 'Answer with exactly one of these option codes';
    lines.push(`  ${instruction}: ${field.choices.codes.join(', ')}`);
  }

  return lines;
}

/**
 * A discounted line says its unit price is before the discount and its total after it; without
 * discount the text stays as it always was.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-083
 */
function positionLine(position: BusinessPartnerPortalExtractionStepTwoPosition): string {
  const discount =
    position.discountAmount === 0
      ? ''
      : ` before a line discount of ${position.discountAmount}${
          position.discountPercent === 0 ? '' : ` (${position.discountPercent} %)`
        }`;

  return `- positionNumber ${position.positionNumber}: ${position.description} (quantity ${position.quantity}, unit price ${position.unitPrice}${discount}, total ${position.positionTotal}, ${
    position.taxRate === null ? 'no tax' : `tax rate ${position.taxRate}`
  })`;
}
