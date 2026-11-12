import type Anthropic from '@anthropic-ai/sdk';
import {
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoDocument,
  type BusinessPartnerPortalExtractionStepTwoPosition,
  type BusinessPartnerPortalExtractionStepTwoReconciliationRequest,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from '@app/business-partner-portal/shared/index.js';

import { businessPartnerPortalAnthropicStepTwoAnswerJsonSchema } from '../types/index.js';
import { businessPartnerPortalAnthropicBuildDocumentBlock } from './business-partner-portal-anthropic-build-document-block.function.js';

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

// Stored with every run (the reader), so a new prompt can be measured against real invoices.
export const BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION = 'step-two-2';

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Look for exactly the fields you are asked for, using the context given for each one.',
  'Copy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.',
  'Never invent a value: use null for a field the document does not show.',
  'A field marked HEADER is answered once. A field marked LINE is answered for every listed position, matched by its positionNumber.',
  'When admitted values are listed, prefer one of them, but answer what is printed if none matches.',
  'When option codes are listed for a field, answer only with those codes, exactly as written: one code, or a list of codes when a list is asked for. Use null when none applies.',
].join('\n');

// Added only when the reconciliation is requested. Adapted from the measured prompt: the target is
// `subtotal + taxAmount = totalAmount`, a commission is a negative line already in the first
// reading, evidence is a list of literal fragments and every amount comes with its operation.
const RECONCILIATION_PROMPT = [
  'You are also the second step of an accounts-payable extraction pipeline for a doubtful invoice. A first model read the attached invoice; its reading is given as JSON and the code found that it does not reconcile or the first model asked for review.',
  'Your job in the reconciliation: validate every value of the first reading against the document, then make the figures reconcile so that subtotal + taxAmount = totalAmount.',
  'Hard rules for the reconciliation:',
  '- Never invent a figure. Every amount you use must be printed on the document or be in the first reading. You may add or subtract printed figures, discard a printed figure that does not belong to this invoice, or move it to another field.',
  '- Every action lists in evidence the exact fragments of the document that justify it, declares its operation (the operands, the operator add, subtract or none, and the result) and explains it in one sentence (for example: "1300.00 discarded: it is an advance already invoiced on invoice D24/26").',
  '- Record a confirm action for each key field you verified without change.',
  '- A discount or commission is a negative line, with its own tax, already in the first reading: it is not a header amount. subtotal is the sum of the taxable bases after it and taxAmount the sum of the taxes after it.',
  '- totalAmount stays what the invoice charges even when the document says it was already collected or paid.',
  '- A printed box labelled "Total" may show the amount before a discount or the sum of the bases: derive the meaning, not the label.',
  '- The reconciled fields are supplierInvoiceNumber, invoiceDate, supplierTin, currencyCode, subtotal, taxAmount and totalAmount; do not change anything else. Do not rewrite lines or the tax breakdown.',
  '- If the figures cannot reconcile with printed figures and a documented reason, set reconciled to false and explain in humanReviewReason what is missing. Never force the result.',
].join('\n');

// One request shape for both modes: the direct call and the single request of a batch.
export function businessPartnerPortalAnthropicBuildStepTwoRequest(
  request: BusinessPartnerPortalExtractionStepTwoRequest,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: 32000,
    system: request.reconciliation ? `${SYSTEM_PROMPT}\n${RECONCILIATION_PROMPT}` : SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          documentBlock(request.document),
          {
            type: 'text',
            text: userText(request.requestedFields, request.positions, request.reconciliation),
          },
        ],
      },
    ],
    // Thinking is left at the model default: Claude Sonnet 5.5 rejects `{ type: 'disabled' }`.
    output_config: {
      format: {
        type: 'json_schema',
        schema: businessPartnerPortalAnthropicStepTwoAnswerJsonSchema(
          request.reconciliation !== null,
        ),
      },
      effort: 'high',
    },
  };
}

function documentBlock(
  document: BusinessPartnerPortalExtractionStepTwoDocument,
): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  const block = businessPartnerPortalAnthropicBuildDocumentBlock(
    document.content,
    document.mediaType,
  );

  if (!block) {
    throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
      `The Anthropic provider reads PDF, PNG, JPEG and WebP documents; received "${document.mediaType}".`,
    );
  }

  return block;
}

function userText(
  fields: readonly BusinessPartnerPortalExtractionStepTwoRequestedField[],
  positions: readonly BusinessPartnerPortalExtractionStepTwoPosition[],
  reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliationRequest | null,
): string {
  return [
    'Read the attached invoice and answer the fields below.',
    '',
    'Requested fields:',
    ...(fields.length === 0 ? ['- none'] : fields.flatMap(fieldLines)),
    '',
    'Positions already stored for this invoice (use positionNumber to answer the LINE fields):',
    ...(positions.length === 0 ? ['- none'] : positions.map(positionLine)),
    ...(reconciliation ? reconciliationLines(reconciliation) : []),
  ].join('\n');
}

function reconciliationLines(
  reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliationRequest,
): string[] {
  const contexts = reconciliation.fieldContexts.flatMap((field) => [
    `- ${field.code}`,
    ...(field.dictionaryContext ? [`  Dictionary context: ${field.dictionaryContext}`] : []),
    ...(field.profileContext ? [`  Profile context: ${field.profileContext}`] : []),
    ...(field.admittedValues.length > 0
      ? [`  Admitted values: ${field.admittedValues.join(', ')}`]
      : []),
  ]);

  return [
    '',
    'Reconciliation requested. Answer the reconciliation block too.',
    '',
    'First reading of the invoice (JSON):',
    JSON.stringify(reconciliation.stepOneReading),
    '',
    'Why the invoice is doubtful (JSON):',
    JSON.stringify(reconciliation.doubtReasons),
    ...(contexts.length > 0 ? ['', 'Context of the fields being reconciled:', ...contexts] : []),
  ];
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

function positionLine(position: BusinessPartnerPortalExtractionStepTwoPosition): string {
  return `- positionNumber ${position.positionNumber}: ${position.description} (quantity ${position.quantity}, unit price ${position.unitPrice}, total ${position.positionTotal})`;
}
